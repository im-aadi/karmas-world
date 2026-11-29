import { useState, useEffect } from 'react'
import {
  ShieldAlert,
  Swords,
  Timer,
  Flag,
  Zap,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Activity
} from 'lucide-react'

export interface CtfMission {
  id: string
  title: string
  category: string
  points: number
  description: string
  targetHost: string
  flagAnswer: string
  solved: boolean
  actionHint: string
}

export interface LiveEventLog {
  id: string
  time: string
  team: 'red' | 'blue' | 'system'
  message: string
  points?: number
}

const ARENA_SCENARIOS = [
  {
    id: 'titan-breach',
    title: 'Operation Titan Breach (Enterprise AD & Cloud)',
    description: 'Adversaries attempt Kerberoasting and lateral movement across a multi-tier Active Directory environment while Blue Team incident responders harden group policies and isolate compromised domain controllers.',
    initialRedControl: 45,
    redMissions: [
      {
        id: 'red-01',
        title: 'Kerberoast Service Principal Names (SPN)',
        category: 'Credential Access',
        points: 250,
        description: 'Query Active Directory for kerberoastable service accounts and extract TGS ticket hashes for offline hashcat cracking.',
        targetHost: 'DC-01.TITAN.CORP (10.0.0.5)',
        flagAnswer: 'FLAG{k3rb3r0s_spn_tgs_cr4ck3d}',
        solved: false,
        actionHint: 'Execute GetUserSPNs.py against Kerberos Port 88'
      },
      {
        id: 'red-02',
        title: 'Pass-the-Hash Lateral Movement via SMB',
        category: 'Lateral Movement',
        points: 300,
        description: 'Reuse extracted NTLM hashes through psexec/smbclient to spawn a SYSTEM shell on the backup database node.',
        targetHost: 'SQL-BACKUP-02 (10.0.0.22)',
        flagAnswer: 'FLAG{ntlm_p4ss_th3_h4sh_syst3m}',
        solved: false,
        actionHint: 'Inject NTLM Hash: aad3b435b51404eeaad3b435b51404ee:31d6cfe0d16ae931b73c59d7e0c089c0'
      }
    ],
    blueMissions: [
      {
        id: 'blue-01',
        title: 'Deploy Snort / Suricata AD Kerberos Rule',
        category: 'Perimeter Defense',
        points: 250,
        description: 'Detect abnormal RC4-HMAC encryption requests for Kerberos TGS tickets and alert the SOC tier-2 analysts.',
        targetHost: 'EDGE-WAF-01 (10.0.0.1)',
        flagAnswer: 'FLAG{sn0rt_k3rb3r0s_rc4_bl0ck}',
        solved: false,
        actionHint: 'Apply signature rule: alert tcp any any -> $DC_SERVERS 88 (msg:"Kerberoast RC4 Attempt")'
      },
      {
        id: 'blue-02',
        title: 'Revoke and Reset KRBTGT Golden Ticket Key',
        category: 'Incident Containment',
        points: 300,
        description: 'Double-rotate the Active Directory KRBTGT password hash to immediately invalidate all forged Golden and Silver tickets.',
        targetHost: 'DC-ROOT-PRIMARY (10.0.0.5)',
        flagAnswer: 'FLAG{krbtgt_d0ubl3_r0t4t10n_succ3ss}',
        solved: false,
        actionHint: 'Run PowerShell ActiveDirectory cmdlet: Reset-KdsRootKey -Immediate'
      }
    ]
  },
  {
    id: 'scada-grid',
    title: 'Zero-Day Power Grid Infiltration (SCADA / ICS)',
    description: 'Offensive actors target Modbus PLC controllers at an electrical substation while industrial control defense engineers apply network segmentation.',
    initialRedControl: 52,
    redMissions: [
      {
        id: 'red-03',
        title: 'Modbus Function Code 0x05 Coil Injection',
        category: 'ICS Intrusion',
        points: 350,
        description: 'Transmit unauthorized Modbus/TCP command packets to trip electrical breaker solenoids at substation 4.',
        targetHost: 'PLC-MODBUS-SUB04 (172.16.8.50:502)',
        flagAnswer: 'FLAG{m0dbus_c01l_0x05_tr1pp3d}',
        solved: false,
        actionHint: 'Craft raw packet payload: 00 01 00 00 00 06 01 05 00 01 ff 00'
      }
    ],
    blueMissions: [
      {
        id: 'blue-03',
        title: 'Enforce Industrial Demilitarized Zone (Purdue Level 3.5)',
        category: 'Network Segmentation',
        points: 350,
        description: 'Configure unidirection data diode firewall rules separating the corporate ERP network from the OT field network.',
        targetHost: 'OT-FIREWALL-PA850 (172.16.8.1)',
        flagAnswer: 'FLAG{purdu3_m0d3l_lvl35_1s0l4t3d}',
        solved: false,
        actionHint: 'Block all inbound TCP 502 packets originating from non-engineering workstations'
      }
    ]
  }
]

export function RedVsBlueCtfArena() {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('titan-breach')
  const [playerFaction, setPlayerFaction] = useState<'red' | 'blue'>('red')
  const [redScore, setRedScore] = useState<number>(1450)
  const [blueScore, setBlueScore] = useState<number>(1300)
  const [matchSeconds, setMatchSeconds] = useState<number>(540) // 9:00 remaining
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(true)
  const [flagInput, setFlagInput] = useState<string>('')
  const [flagNotice, setFlagNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null)
  const [solvedMissions, setSolvedMissions] = useState<Record<string, boolean>>({})

  const scenario = ARENA_SCENARIOS.find((s) => s.id === selectedScenarioId) || ARENA_SCENARIOS[0]

  const [eventLogs, setEventLogs] = useState<LiveEventLog[]>([
    { id: 'ev-1', time: '09:00', team: 'system', message: 'Round started: Operation Titan Breach arena initialized.' },
    { id: 'ev-2', time: '08:42', team: 'red', message: 'Agent "shadow_h4cker" dropped reverse beacon on DMZ-WEB-01.', points: 150 },
    { id: 'ev-3', time: '08:15', team: 'blue', message: 'Defender "sentinel_sec" applied EDR isolation on DMZ-WEB-01.', points: 150 },
    { id: 'ev-4', time: '07:55', team: 'red', message: 'Agent "cyber_viper" dumped memory hashes from LSASS.', points: 200 },
    { id: 'ev-5', time: '07:30', team: 'blue', message: 'Defender "patch_guardian" applied YARA memory signature match.', points: 200 }
  ])

  // Timer Countdown Effect
  useEffect(() => {
    if (!isTimerRunning) return
    const timer = setInterval(() => {
      setMatchSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [isTimerRunning])

  // Periodic simulated arena background activity
  useEffect(() => {
    if (!isTimerRunning || matchSeconds <= 0) return
    const interval = setInterval(() => {
      const isRed = Math.random() > 0.5
      const nowMin = Math.floor(matchSeconds / 60)
      const nowSec = (matchSeconds % 60).toString().padStart(2, '0')
      const timeStr = `${nowMin}:${nowSec}`

      if (isRed) {
        const msgs = [
          'Red Team operator probed port 445 on DC-02.',
          'Red Team automated worm attempted SMB relay attack.',
          'Red Team exfiltrated 45 KB of encrypted customer records.'
        ]
        const m = msgs[Math.floor(Math.random() * msgs.length)]
        setRedScore((s) => s + 50)
        setEventLogs((prev) => [{ id: `ev-${Date.now()}`, time: timeStr, team: 'red', message: m, points: 50 }, ...prev.slice(0, 15)])
      } else {
        const msgs = [
          'Blue Team deployed WAF rate-limit rule against scanner IP.',
          'Blue Team SOC analyst revoked compromised service account.',
          'Blue Team analyst verified TLS 1.3 certificate chain.'
        ]
        const m = msgs[Math.floor(Math.random() * msgs.length)]
        setBlueScore((s) => s + 50)
        setEventLogs((prev) => [{ id: `ev-${Date.now()}`, time: timeStr, team: 'blue', message: m, points: 50 }, ...prev.slice(0, 15)])
      }
    }, 12000)

    return () => clearInterval(interval)
  }, [isTimerRunning, matchSeconds])

  const handleExecuteMissionAction = (mission: CtfMission) => {
    if (solvedMissions[mission.id]) return

    setSolvedMissions((prev) => ({ ...prev, [mission.id]: true }))
    const nowMin = Math.floor(matchSeconds / 60)
    const nowSec = (matchSeconds % 60).toString().padStart(2, '0')
    const timeStr = `${nowMin}:${nowSec}`

    if (playerFaction === 'red') {
      setRedScore((s) => s + mission.points)
      setEventLogs((prev) => [
        {
          id: `ev-${Date.now()}`,
          time: timeStr,
          team: 'red',
          message: `🎯 YOU completed mission: "${mission.title}"! Captured Flag: ${mission.flagAnswer}`,
          points: mission.points
        },
        ...prev
      ])
      setFlagNotice({ text: `🎉 Mission Complete! +${mission.points} Points awarded to Red Team! Flag: ${mission.flagAnswer}`, type: 'success' })
    } else {
      setBlueScore((s) => s + mission.points)
      setEventLogs((prev) => [
        {
          id: `ev-${Date.now()}`,
          time: timeStr,
          team: 'blue',
          message: `🛡️ YOU completed defense mission: "${mission.title}"! Applied Defense Flag: ${mission.flagAnswer}`,
          points: mission.points
        },
        ...prev
      ])
      setFlagNotice({ text: `🛡️ Threat Mitigated! +${mission.points} Points awarded to Blue Team! Defense Token: ${mission.flagAnswer}`, type: 'success' })
    }
  }

  const handleManualFlagSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = flagInput.trim()
    if (!clean) return

    const allMissions = [...scenario.redMissions, ...scenario.blueMissions]
    const matched = allMissions.find((m) => m.flagAnswer.toLowerCase() === clean.toLowerCase())

    if (matched && !solvedMissions[matched.id]) {
      handleExecuteMissionAction(matched)
      setFlagInput('')
    } else if (matched && solvedMissions[matched.id]) {
      setFlagNotice({ text: 'This flag has already been submitted for your faction.', type: 'error' })
    } else {
      setFlagNotice({ text: 'Invalid Flag format or checksum failure. Check your target syntax and try again.', type: 'error' })
    }
  }

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const totalPoints = redScore + blueScore
  const redPercentage = Math.round((redScore / (totalPoints || 1)) * 100)
  const bluePercentage = 100 - redPercentage

  const currentMissions = playerFaction === 'red' ? scenario.redMissions : scenario.blueMissions

  return (
    <section id="arena" className="ctf-arena-section" style={{ padding: '40px 0', background: '#060a0f', color: '#e2e8f0' }}>
      <div className="wrap">
        {/* Section Heading */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px', marginBottom: '24px' }}>
          <div>
            <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span className="eyebrow-line" /> LIVE MULTIPLAYER CYBER RANGE
            </div>
            <h2 style={{ fontSize: '28px', margin: '8px 0 6px', letterSpacing: '-0.02em', color: '#f8fafc' }}>
              Red vs Blue <span style={{ color: 'var(--mint)' }}>CTF Arena</span>
            </h2>
            <p style={{ color: '#8fa0b0', fontSize: '13px', margin: 0, maxWidth: '640px', lineHeight: '1.6' }}>
              Step into an active cyber battleground. Join the <strong>Red Team</strong> to execute offensive exploits or rally with the <strong>Blue Team</strong> to detect intrusions and patch zero-day perimeters.
            </p>
          </div>

          {/* Faction Selector Pill */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600 }}>
              Choose Your Faction:
            </span>
            <div style={{ display: 'inline-flex', background: '#0b131e', padding: '4px', borderRadius: '8px', border: '1px solid #1c2b3d' }}>
              <button
                type="button"
                onClick={() => setPlayerFaction('red')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: playerFaction === 'red' ? '#ef4444' : 'transparent',
                  color: playerFaction === 'red' ? '#ffffff' : '#f87171',
                  boxShadow: playerFaction === 'red' ? '0 0 15px rgba(239, 68, 68, 0.4)' : 'none',
                  transition: 'all 0.2s'
                }}
              >
                🔴 Red Team (Offense)
              </button>
              <button
                type="button"
                onClick={() => setPlayerFaction('blue')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 18px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: 'none',
                  background: playerFaction === 'blue' ? '#38bdf8' : 'transparent',
                  color: playerFaction === 'blue' ? '#041018' : '#7dd3fc',
                  boxShadow: playerFaction === 'blue' ? '0 0 15px rgba(56, 189, 248, 0.4)' : 'none',
                  transition: 'all 0.2s'
                }}
              >
                🔵 Blue Team (Defense)
              </button>
            </div>
          </div>
        </div>

        {/* Live Arena Telemetry & Territory Bar */}
        <div
          style={{
            background: '#0d1522',
            border: '1px solid #1c2c3e',
            borderRadius: '10px',
            padding: '20px',
            marginBottom: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}
        >
          {/* Top Scoreboard Strip */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: '#ef4444', fontWeight: 700, textTransform: 'uppercase' }}>🔴 Red Team Score</span>
                <strong style={{ fontSize: '26px', color: '#f87171', fontFamily: 'var(--mono)' }}>{redScore.toLocaleString()} PTS</strong>
              </div>
              <span style={{ fontSize: '20px', color: '#475569', fontWeight: 300 }}>VS</span>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase' }}>🔵 Blue Team Score</span>
                <strong style={{ fontSize: '26px', color: '#7dd3fc', fontFamily: 'var(--mono)' }}>{blueScore.toLocaleString()} PTS</strong>
              </div>
            </div>

            {/* Timer & Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#070c14', padding: '8px 16px', borderRadius: '8px', border: '1px solid #1a2736' }}>
              <Timer size={18} color="var(--mint)" />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '9px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600 }}>Match Clock</span>
                <span style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--mono)', color: matchSeconds < 60 ? '#ef4444' : '#f8fafc' }}>
                  {formatTimer(matchSeconds)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsTimerRunning((r) => !r)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                title={isTimerRunning ? 'Pause Match' : 'Resume Match'}
              >
                {isTimerRunning ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMatchSeconds(600)
                  setIsTimerRunning(true)
                  setRedScore(1200)
                  setBlueScore(1200)
                  setSolvedMissions({})
                }}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                title="Reset Match"
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>

          {/* Territory Control Tug-of-War Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontFamily: 'var(--mono)', marginBottom: '6px' }}>
              <span style={{ color: '#ef4444', fontWeight: 700 }}>Red Control: {redPercentage}%</span>
              <span style={{ color: '#7a8e9e' }}>Infrastructure Dominance</span>
              <span style={{ color: '#38bdf8', fontWeight: 700 }}>Blue Control: {bluePercentage}%</span>
            </div>
            <div style={{ height: '12px', width: '100%', background: '#1e293b', borderRadius: '6px', overflow: 'hidden', display: 'flex' }}>
              <div
                style={{
                  width: `${redPercentage}%`,
                  background: 'linear-gradient(90deg, #b91c1c, #ef4444)',
                  transition: 'width 0.4s ease'
                }}
              />
              <div
                style={{
                  width: `${bluePercentage}%`,
                  background: 'linear-gradient(90deg, #0284c7, #38bdf8)',
                  transition: 'width 0.4s ease'
                }}
              />
            </div>
          </div>
        </div>

        {/* Flag Notice Feedback Banner */}
        {flagNotice && (
          <div
            style={{
              padding: '12px 18px',
              borderRadius: '8px',
              marginBottom: '20px',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: flagNotice.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              border: flagNotice.type === 'success' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)',
              color: flagNotice.type === 'success' ? '#a7f3d0' : '#fca5a5'
            }}
          >
            {flagNotice.type === 'success' ? <CheckCircle2 size={16} /> : <ShieldAlert size={16} />}
            <span>{flagNotice.text}</span>
          </div>
        )}

        {/* 2-Column Content: Active Missions vs Live Event Stream */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
          {/* Left Column: Player Faction Active Operations */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h4 style={{ margin: 0, fontSize: '15px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Swords size={16} color={playerFaction === 'red' ? '#ef4444' : '#38bdf8'} />
                Active {playerFaction === 'red' ? 'Offensive Strikes' : 'Defensive Hardening Missions'}
              </h4>
              <div style={{ display: 'flex', gap: '6px' }}>
                {ARENA_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setSelectedScenarioId(sc.id)
                      setSolvedMissions({})
                    }}
                    style={{
                      background: selectedScenarioId === sc.id ? 'rgba(184, 242, 126, 0.15)' : '#070c14',
                      color: selectedScenarioId === sc.id ? 'var(--mint)' : '#8fa0b0',
                      border: selectedScenarioId === sc.id ? '1px solid rgba(184, 242, 126, 0.4)' : '1px solid #1a2736',
                      padding: '4px 10px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    {sc.title.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            {currentMissions.map((m) => {
              const isDone = !!solvedMissions[m.id]
              return (
                <div
                  key={m.id}
                  style={{
                    background: '#0a1017',
                    border: isDone ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid #1a2736',
                    borderRadius: '8px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          textTransform: 'uppercase',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: playerFaction === 'red' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                          color: playerFaction === 'red' ? '#f87171' : '#38bdf8'
                        }}
                      >
                        {m.category}
                      </span>
                      <span style={{ fontSize: '11px', color: '#64748b' }}>Target: {m.targetHost}</span>
                    </div>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: '12px', fontWeight: 700, color: 'var(--mint)' }}>
                      +{m.points} PTS
                    </span>
                  </div>

                  <h5 style={{ margin: 0, fontSize: '14px', color: '#f1f5f9' }}>{m.title}</h5>
                  <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: '1.5' }}>{m.description}</p>

                  <div style={{ background: '#05090e', padding: '8px 12px', borderRadius: '6px', fontSize: '11px', fontFamily: 'var(--mono)', color: '#7dd3fc' }}>
                    <strong>Action:</strong> {m.actionHint}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                    <button
                      type="button"
                      disabled={isDone}
                      onClick={() => handleExecuteMissionAction(m)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: isDone ? '#10b981' : playerFaction === 'red' ? '#ef4444' : '#0284c7',
                        color: '#ffffff',
                        fontWeight: 700,
                        fontSize: '11px',
                        padding: '6px 16px',
                        borderRadius: '5px',
                        border: 'none',
                        cursor: isDone ? 'default' : 'pointer'
                      }}
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 size={13} /> Mission Secured
                        </>
                      ) : (
                        <>
                          <Zap size={13} /> Execute {playerFaction === 'red' ? 'Exploit' : 'Defense'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}

            {/* Manual Flag Submission Input */}
            <div style={{ background: '#0d1520', border: '1px solid #1a2736', borderRadius: '8px', padding: '16px' }}>
              <h5 style={{ margin: '0 0 8px', fontSize: '12px', textTransform: 'uppercase', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Flag size={13} color="var(--mint)" /> Direct Flag Submission Terminal
              </h5>
              <form onSubmit={handleManualFlagSubmit} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={flagInput}
                  onChange={(e) => setFlagInput(e.target.value)}
                  placeholder="FLAG{your_captured_hash_here}..."
                  style={{
                    flex: 1,
                    background: '#070c14',
                    border: '1px solid #233446',
                    color: '#f8fafc',
                    fontFamily: 'var(--mono)',
                    fontSize: '12px',
                    padding: '8px 12px',
                    borderRadius: '5px',
                    outline: 'none'
                  }}
                />
                <button
                  type="submit"
                  style={{
                    background: 'var(--mint)',
                    color: '#061016',
                    border: 'none',
                    padding: '8px 16px',
                    borderRadius: '5px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Submit Flag
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Live Combat Event Stream & Leaderboard */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ background: '#080d14', border: '1px solid #162434', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ padding: '10px 14px', background: '#0e1722', borderBottom: '1px solid #182636', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mint)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Activity size={13} /> Live Combat Syslog Stream
                </span>
                <span style={{ fontSize: '10px', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} /> Live Broadcast
                </span>
              </div>

              <div style={{ flex: 1, padding: '12px', overflowY: 'auto', maxHeight: '340px', fontFamily: 'var(--mono)', fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {eventLogs.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '4px',
                      background: ev.team === 'red' ? 'rgba(239, 68, 68, 0.08)' : ev.team === 'blue' ? 'rgba(56, 189, 248, 0.08)' : '#0f1722',
                      borderLeft: ev.team === 'red' ? '3px solid #ef4444' : ev.team === 'blue' ? '3px solid #38bdf8' : '3px solid #64748b',
                      color: '#cbd5e1'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                      <span style={{ color: '#64748b', fontSize: '10px' }}>[{ev.time}]</span>
                      {ev.points && (
                        <span style={{ color: ev.team === 'red' ? '#f87171' : '#38bdf8', fontWeight: 700, fontSize: '10px' }}>
                          +{ev.points} PTS
                        </span>
                      )}
                    </div>
                    <div>{ev.message}</div>
                  </div>
                ))}
              </div>

              {/* Mini Leaderboard footer */}
              <div style={{ padding: '12px 14px', background: '#0b131e', borderTop: '1px solid #162434' }}>
                <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                  Top Arena Hacker Rankings:
                </span>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontFamily: 'var(--mono)' }}>
                  <span style={{ color: '#ef4444' }}>🥇 1. shadow_h4cker (Red) - 850 PTS</span>
                  <span style={{ color: '#38bdf8' }}>🥈 2. sentinel_sec (Blue) - 750 PTS</span>
                  <span style={{ color: 'var(--mint)' }}>🥉 3. YOU ({playerFaction}) - 550 PTS</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
