import { useState, useMemo } from 'react'
import {
  Terminal,
  Radio,
  Filter,
  Play,
  ShieldAlert,
  ShieldCheck,
  Copy,
  ChevronRight,
  ChevronDown,
  FileCode,
  Layers,
  Cpu
} from 'lucide-react'

export interface PacketItem {
  id: number
  time: string
  source: string
  destination: string
  protocol: 'TCP' | 'UDP' | 'HTTP' | 'DNS' | 'ICMP' | 'TLS'
  length: number
  info: string
  summary: string
  layers: {
    frame: string
    ethernet: string
    ip: string
    transport: string
    application?: string
  }
  hex: string
  ascii: string
  streamData?: { client: string; server: string }
}

export interface NmapTarget {
  id: string
  name: string
  ip: string
  os: string
  role: string
  ports: Array<{
    port: number
    proto: 'tcp' | 'udp'
    state: 'open' | 'filtered' | 'closed'
    service: string
    version: string
    cve?: string
    severity?: 'low' | 'medium' | 'high' | 'critical'
  }>
}

const NMAP_TARGETS: NmapTarget[] = [
  {
    id: 'corp-dc',
    name: 'Corp Domain Controller (DC-01)',
    ip: '192.168.1.100',
    os: 'Windows Server 2022 Datacenter',
    role: 'Active Directory, Kerberos, DNS & SMB Root',
    ports: [
      { port: 53, proto: 'tcp', state: 'open', service: 'domain', version: 'Microsoft DNS 6.3.9600' },
      { port: 88, proto: 'tcp', state: 'open', service: 'kerberos-sec', version: 'Microsoft Windows Kerberos' },
      { port: 135, proto: 'tcp', state: 'open', service: 'msrpc', version: 'Microsoft Windows RPC' },
      { port: 389, proto: 'tcp', state: 'open', service: 'ldap', version: 'Microsoft Windows Active Directory LDAP' },
      { port: 445, proto: 'tcp', state: 'open', service: 'microsoft-ds', version: 'Windows SMBv3 (Signing Required)' },
      { port: 3389, proto: 'tcp', state: 'open', service: 'ms-wbt-server', version: 'Microsoft Terminal Services (NLA Enforced)' },
      { port: 49154, proto: 'tcp', state: 'filtered', service: 'msrpc', version: 'RPC Dynamic Ports' },
    ]
  },
  {
    id: 'web-prod',
    name: 'Production Web App Server',
    ip: '10.0.0.15',
    os: 'Ubuntu Linux 22.04 LTS (Kernel 5.15)',
    role: 'Nginx Reverse Proxy, REST API & Database',
    ports: [
      { port: 22, proto: 'tcp', state: 'open', service: 'ssh', version: 'OpenSSH 8.9p1 Ubuntu-3ubuntu0.6' },
      { port: 80, proto: 'tcp', state: 'open', service: 'http', version: 'Nginx 1.18.0 (Redirects 301 to HTTPS)' },
      { port: 443, proto: 'tcp', state: 'open', service: 'https', version: 'Nginx 1.18.0 (TLS 1.3, HSTS Enabled)' },
      { port: 3000, proto: 'tcp', state: 'filtered', service: 'node-app', version: 'Node.js Express Internal API' },
      { port: 3306, proto: 'tcp', state: 'closed', service: 'mysql', version: 'MySQL 8.0.35 (Localhost Binding Only)' },
      { port: 8080, proto: 'tcp', state: 'open', service: 'http-proxy', version: 'Apache Tomcat 9.0.41', cve: 'CVE-2021-44228 (Log4j Vulnerability Detected)', severity: 'critical' }
    ]
  },
  {
    id: 'scada-plc',
    name: 'Industrial SCADA / Modbus Gateway',
    ip: '172.16.4.88',
    os: 'Embedded VxWorks 6.9',
    role: 'Substation Telemetry & Programmable Logic Controller',
    ports: [
      { port: 23, proto: 'tcp', state: 'open', service: 'telnet', version: 'VxWorks telnetd (Cleartext Default Login)', cve: 'CVE-2019-12255 (URGENT/11 Buffer Overflow)', severity: 'high' },
      { port: 80, proto: 'tcp', state: 'open', service: 'http', version: 'GoAhead-Webs 2.5 Embedded' },
      { port: 502, proto: 'tcp', state: 'open', service: 'modbus', version: 'Modbus/TCP Industrial Control Protocol' },
      { port: 161, proto: 'udp', state: 'open', service: 'snmp', version: 'SNMPv1/v2c (Public Community String Exposed)', severity: 'medium' }
    ]
  }
]

const PCAP_SCENARIOS: {
  id: string
  title: string
  description: string
  suspiciousSummary: string
  packets: PacketItem[]
}[] = [
  {
    id: 'http-auth',
    title: 'HTTP Credential Sniffing on Port 80',
    description: 'Unencrypted web traffic captured over a shared LAN showing cleartext login credentials and session tokens.',
    suspiciousSummary: 'Unencrypted HTTP POST transmitting password="SuperSecretPassword2026!" in cleartext over TCP port 80.',
    packets: [
      {
        id: 1,
        time: '0.000000',
        source: '192.168.1.45',
        destination: '10.0.0.15',
        protocol: 'TCP',
        length: 74,
        info: '54210 → 80 [SYN] Seq=0 Win=64240 Len=0 MSS=1460',
        summary: 'TCP Three-Way Handshake Step 1 (SYN)',
        layers: {
          frame: 'Frame 1: 74 bytes on wire (592 bits)',
          ethernet: 'Ethernet II, Src: 00:0c:29:4a:12:ef, Dst: 00:50:56:c0:00:08',
          ip: 'Internet Protocol Version 4, Src: 192.168.1.45, Dst: 10.0.0.15',
          transport: 'Transmission Control Protocol, Src Port: 54210, Dst Port: 80, Flags: [SYN]'
        },
        hex: '0000  00 50 56 c0 00 08 00 0c  29 4a 12 ef 08 00 45 00\n0010  00 3c b2 a1 40 00 40 06  e3 1a c0 a8 01 2d 0a 00\n0020  00 0f d3 c2 00 50 2a 34  1b 8e 00 00 00 00 a0 02',
        ascii: '.PV.....)J....E...<..@.@.....-.....P*4..........'
      },
      {
        id: 2,
        time: '0.000412',
        source: '10.0.0.15',
        destination: '192.168.1.45',
        protocol: 'TCP',
        length: 74,
        info: '80 → 54210 [SYN, ACK] Seq=0 Ack=1 Win=65160 Len=0 MSS=1460',
        summary: 'TCP Three-Way Handshake Step 2 (SYN-ACK)',
        layers: {
          frame: 'Frame 2: 74 bytes on wire (592 bits)',
          ethernet: 'Ethernet II, Src: 00:50:56:c0:00:08, Dst: 00:0c:29:4a:12:ef',
          ip: 'Internet Protocol Version 4, Src: 10.0.0.15, Dst: 192.168.1.45',
          transport: 'Transmission Control Protocol, Src Port: 80, Dst Port: 54210, Flags: [SYN, ACK]'
        },
        hex: '0000  00 0c 29 4a 12 ef 00 50  56 c0 00 08 08 00 45 00\n0010  00 3c 00 00 40 00 40 06  95 bc 0a 00 00 0f c0 a8\n0020  01 2d 00 50 d3 c2 91 f4  88 c1 2a 34 1b 8f a0 12',
        ascii: '..)J...PV.....E...<..@.@.........-.P......*4....'
      },
      {
        id: 3,
        time: '0.000845',
        source: '192.168.1.45',
        destination: '10.0.0.15',
        protocol: 'HTTP',
        length: 382,
        info: 'POST /api/v1/auth/login HTTP/1.1 (application/x-www-form-urlencoded)',
        summary: 'Cleartext HTTP POST with Sensitive Login Credentials',
        layers: {
          frame: 'Frame 3: 382 bytes on wire (3056 bits)',
          ethernet: 'Ethernet II, Src: 00:0c:29:4a:12:ef, Dst: 00:50:56:c0:00:08',
          ip: 'Internet Protocol Version 4, Src: 192.168.1.45, Dst: 10.0.0.15',
          transport: 'Transmission Control Protocol, Src Port: 54210, Dst Port: 80',
          application: 'Hypertext Transfer Protocol, POST /api/v1/auth/login HTTP/1.1\r\nHost: 10.0.0.15\r\nContent-Type: application/x-www-form-urlencoded\r\n\r\nusername=admin&password=SuperSecretPassword2026!&remember=true'
        },
        hex: '0000  50 4f 53 54 20 2f 61 70  69 2f 76 31 2f 61 75 74  POST /api/v1/aut\n0010  68 2f 6c 6f 67 69 6e 20  48 54 54 50 2f 31 2e 31  h/login HTTP/1.1\n0020  0d 0a 48 6f 73 74 3a 20  31 30 2e 30 2e 30 2e 31  ..Host: 10.0.0.1\n0030  35 0d 0a 0d 0a 75 73 65  72 6e 61 6d 65 3d 61 64  5....username=ad\n0040  6d 69 6e 26 70 61 73 73  77 6f 72 64 3d 53 75 70  min&password=Sup\n0050  65 72 53 65 63 72 65 74  50 61 73 73 77 6f 72 64  erSecretPassword\n0060  32 30 32 36 21                                   2026!',
        ascii: 'POST /api/v1/auth/login HTTP/1.1\r\nHost: 10.0.0.15\r\n\r\nusername=admin&password=SuperSecretPassword2026!',
        streamData: {
          client: 'POST /api/v1/auth/login HTTP/1.1\r\nHost: 10.0.0.15\r\nUser-Agent: Mozilla/5.0 Chrome/122.0\r\nContent-Type: application/x-www-form-urlencoded\r\nContent-Length: 64\r\n\r\nusername=admin&password=SuperSecretPassword2026!&remember=true',
          server: 'HTTP/1.1 200 OK\r\nServer: nginx/1.18.0\r\nDate: Sun, 29 Nov 2026 23:15:00 GMT\r\nContent-Type: application/json\r\n\r\n{"status":"success","session_id":"sess_98fa4c8812e","role":"sysadmin"}'
        }
      },
      {
        id: 4,
        time: '0.001920',
        source: '10.0.0.15',
        destination: '192.168.1.45',
        protocol: 'HTTP',
        length: 294,
        info: 'HTTP/1.1 200 OK (application/json)',
        summary: 'Server Response with Session Token',
        layers: {
          frame: 'Frame 4: 294 bytes on wire (2352 bits)',
          ethernet: 'Ethernet II, Src: 00:50:56:c0:00:08, Dst: 00:0c:29:4a:12:ef',
          ip: 'Internet Protocol Version 4, Src: 10.0.0.15, Dst: 192.168.1.45',
          transport: 'Transmission Control Protocol, Src Port: 80, Dst Port: 54210',
          application: 'HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n{"status":"success","session_id":"sess_98fa4c8812e"}'
        },
        hex: '0000  48 54 54 50 2f 31 2e 31  20 32 30 30 20 4f 4b 0d  HTTP/1.1 200 OK.\n0010  0a 43 6f 6e 74 65 6e 74  2d 54 79 70 65 3a 20 61  .Content-Type: a',
        ascii: 'HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n{"status":"success"}'
      }
    ]
  },
  {
    id: 'dns-tunnel',
    title: 'DNS Tunneling & C2 Data Exfiltration',
    description: 'Stealthy data exfiltration embedding Base64 encrypted file chunks inside high-frequency DNS query TXT and A records.',
    suspiciousSummary: 'Suspicious DNS query TXT with high entropy subdomain: "dG9wX3NlY3JldF9wYXNz.c2.attacker-cdn.net".',
    packets: [
      {
        id: 1,
        time: '0.000000',
        source: '192.168.1.88',
        destination: '192.168.1.1',
        protocol: 'DNS',
        length: 98,
        info: 'Standard query 0x1a4f TXT dG9wX3NlY3JldF9wYXNz.c2.attacker-cdn.net',
        summary: 'Anomalous DNS TXT Query containing Base64 encoded payload',
        layers: {
          frame: 'Frame 1: 98 bytes on wire (784 bits)',
          ethernet: 'Ethernet II, Src: 00:15:5d:01:23:45, Dst: 00:50:56:fd:42:01',
          ip: 'Internet Protocol Version 4, Src: 192.168.1.88, Dst: 192.168.1.1',
          transport: 'User Datagram Protocol, Src Port: 51240, Dst Port: 53',
          application: 'Domain Name System (query)\r\nName: dG9wX3NlY3JldF9wYXNz.c2.attacker-cdn.net\r\nType: TXT (16)\r\nClass: IN (1)'
        },
        hex: '0000  1a 4f 01 00 00 01 00 00  00 00 00 00 18 64 47 39  .O...........dG9\n0010  77 58 33 4e 6c 59 33 4a  6c 64 46 39 77 59 58 4e  wX3NlY3JldF9wYXN\n0020  7a 02 63 32 0c 61 74 74  61 63 6b 65 72 2d 63 64  z.c2.attacker-cd',
        ascii: '.O...dG9wX3NlY3JldF9wYXNz.c2.attacker-cdn.net'
      },
      {
        id: 2,
        time: '0.042100',
        source: '192.168.1.1',
        destination: '192.168.1.88',
        protocol: 'DNS',
        length: 120,
        info: 'Standard query response 0x1a4f TXT "ACK_CHUNK_01_OK"',
        summary: 'DNS C2 Server acknowledgment returning beacon command',
        layers: {
          frame: 'Frame 2: 120 bytes on wire (960 bits)',
          ethernet: 'Ethernet II, Src: 00:50:56:fd:42:01, Dst: 00:15:5d:01:23:45',
          ip: 'Internet Protocol Version 4, Src: 192.168.1.1, Dst: 192.168.1.88',
          transport: 'User Datagram Protocol, Src Port: 53, Dst Port: 51240',
          application: 'Domain Name System (response)\r\nAnswers: TXT "ACK_CHUNK_01_OK"'
        },
        hex: '0000  1a 4f 81 80 00 01 00 01  00 00 00 00 11 41 43 4b  .O...........ACK\n0010  5f 43 48 55 4e 4b 5f 30  31 5f 4f 4b              _CHUNK_01_OK',
        ascii: '.O...ACK_CHUNK_01_OK'
      }
    ]
  }
]

export function PcapNmapCliSandbox() {
  const [activeSubTab, setActiveSubTab] = useState<'nmap' | 'wireshark'>('nmap')

  // Nmap State
  const [selectedTargetId, setSelectedTargetId] = useState<string>('corp-dc')
  const [nmapFlags, setNmapFlags] = useState<string>('-sS -sV -T4')
  const [customCmd, setCustomCmd] = useState<string>('nmap -sS -sV -T4 192.168.1.100')
  const [isScanning, setIsScanning] = useState(false)
  const [scanOutput, setScanOutput] = useState<string | null>(null)
  const [activeScanTarget, setActiveScanTarget] = useState<NmapTarget>(NMAP_TARGETS[0])

  // Wireshark State
  const [activeScenarioId, setActiveScenarioId] = useState<string>('http-auth')
  const [wiresharkFilter, setWiresharkFilter] = useState<string>('')
  const [selectedPacketId, setSelectedPacketId] = useState<number>(1)
  const [expandedLayer, setExpandedLayer] = useState<string | null>('application')
  const [streamModalOpen, setStreamModalOpen] = useState(false)
  const [copiedHex, setCopiedHex] = useState(false)

  const activeTarget = useMemo(
    () => NMAP_TARGETS.find((t) => t.id === selectedTargetId) || NMAP_TARGETS[0],
    [selectedTargetId]
  )

  const currentScenario = useMemo(
    () => PCAP_SCENARIOS.find((s) => s.id === activeScenarioId) || PCAP_SCENARIOS[0],
    [activeScenarioId]
  )

  const filteredPackets = useMemo(() => {
    if (!wiresharkFilter.trim()) return currentScenario.packets
    const f = wiresharkFilter.toLowerCase().trim()
    return currentScenario.packets.filter((p) => {
      if (f === 'http') return p.protocol === 'HTTP'
      if (f === 'dns') return p.protocol === 'DNS'
      if (f === 'tcp') return p.protocol === 'TCP'
      if (f.includes('80')) return p.info.includes('80') || p.layers.transport.includes('80')
      if (f.includes('syn')) return p.info.includes('SYN')
      if (f.includes('admin')) return p.ascii.toLowerCase().includes('admin') || p.info.toLowerCase().includes('admin')
      return (
        p.protocol.toLowerCase().includes(f) ||
        p.source.toLowerCase().includes(f) ||
        p.destination.toLowerCase().includes(f) ||
        p.info.toLowerCase().includes(f)
      )
    })
  }, [currentScenario, wiresharkFilter])

  const selectedPacket = useMemo(
    () => filteredPackets.find((p) => p.id === selectedPacketId) || filteredPackets[0] || currentScenario.packets[0],
    [filteredPackets, selectedPacketId, currentScenario]
  )

  const handleRunNmapScan = () => {
    setIsScanning(true)
    setScanOutput(null)
    setActiveScanTarget(activeTarget)

    setTimeout(() => {
      setIsScanning(false)
      const openCount = activeTarget.ports.filter((p) => p.state === 'open').length
      const filteredCount = activeTarget.ports.filter((p) => p.state === 'filtered').length
      const closedCount = activeTarget.ports.filter((p) => p.state === 'closed').length

      const out = [
        `Starting Nmap 7.94 ( https://nmap.org ) at 2026-11-29 23:20 UTC`,
        `Initiating SYN Stealth Scan at 23:20`,
        `Scanning ${activeTarget.ip} [1000 ports]`,
        `Discovered open port(s) on ${activeTarget.ip}`,
        `Completed SYN Stealth Scan in 1.42s (${activeTarget.ports.length} total ports scanned)`,
        `Initiating Service scan at 23:20`,
        `Completed Service scan in 2.10s (Services: ${openCount} open, ${filteredCount} filtered, ${closedCount} closed)`,
        `\nNmap scan report for ${activeTarget.name} (${activeTarget.ip})`,
        `Host is up (0.00042s latency).`,
        `Not shown: 993 closed tcp ports (reset)`,
        `\nPORT      STATE    SERVICE        VERSION`,
        ...activeTarget.ports.map((p) => {
          const pStr = `${p.port}/${p.proto}`.padEnd(9)
          const stateStr = p.state.padEnd(8)
          const srvStr = p.service.padEnd(14)
          return `${pStr} ${stateStr} ${srvStr} ${p.version}`
        }),
        `\nOS details: ${activeTarget.os}`,
        `Network Distance: 1 hop`,
        `\nNmap done: 1 IP address (1 host up) scanned in 3.52 seconds.`
      ].join('\n')

      setScanOutput(out)
    }, 1200)
  }

  const handleCopyHex = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopiedHex(true)
    setTimeout(() => setCopiedHex(false), 2000)
  }

  return (
    <div className="pcap-nmap-sandbox-container">
      {/* Sandbox Header */}
      <div className="sandbox-header" style={{ marginBottom: '20px' }}>
        <div>
          <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span className="eyebrow-line" /> ADVANCED CLI & PROTOCOL ANALYSIS
          </div>
          <h3 style={{ margin: '6px 0', fontSize: '22px' }}>Interactive Nmap & Wireshark Sandbox</h3>
          <p style={{ color: '#8c9ba5', fontSize: '13px', margin: 0 }}>
            Execute real recon syntax with active host enumeration, inspect live PCAP byte streams, and decode protocol encapsulation layers in-browser.
          </p>
        </div>

        {/* Mode Switcher */}
        <div style={{ display: 'inline-flex', background: '#0b131e', padding: '4px', borderRadius: '8px', border: '1px solid #1c2b3d' }}>
          <button
            type="button"
            onClick={() => setActiveSubTab('nmap')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              background: activeSubTab === 'nmap' ? 'var(--mint)' : 'transparent',
              color: activeSubTab === 'nmap' ? '#061016' : '#8fa0b0',
              transition: 'all 0.2s'
            }}
          >
            <Terminal size={14} /> Nmap Port Scanner
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('wireshark')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              background: activeSubTab === 'wireshark' ? 'var(--mint)' : 'transparent',
              color: activeSubTab === 'wireshark' ? '#061016' : '#8fa0b0',
              transition: 'all 0.2s'
            }}
          >
            <Radio size={14} /> Wireshark PCAP Inspector
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. NMAP SCANNER SUB-TAB */}
      {/* ========================================================================= */}
      {activeSubTab === 'nmap' && (
        <div className="nmap-workbench" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Controls Bar */}
          <div
            style={{
              background: '#0d1520',
              border: '1px solid #1a2736',
              borderRadius: '8px',
              padding: '16px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              alignItems: 'center'
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600, marginBottom: '6px' }}>
                Select Target Node
              </label>
              <select
                value={selectedTargetId}
                onChange={(e) => {
                  setSelectedTargetId(e.target.value)
                  const t = NMAP_TARGETS.find((item) => item.id === e.target.value)
                  if (t) setCustomCmd(`nmap ${nmapFlags} ${t.ip}`)
                }}
                style={{
                  width: '100%',
                  background: '#070d14',
                  border: '1px solid #233446',
                  color: '#e2e8f0',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontFamily: 'inherit'
                }}
              >
                {NMAP_TARGETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.ip})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600, marginBottom: '6px' }}>
                Scan Preset Technique
              </label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { label: 'Stealth SYN (-sS)', flags: '-sS -T4' },
                  { label: 'Version Detection (-sV)', flags: '-sS -sV -T4' },
                  { label: 'NSE Vuln Scripts (--script vuln)', flags: '-sV --script=vuln' },
                  { label: 'Aggressive OS Fingerprint (-A)', flags: '-A -T4' }
                ].map((preset) => (
                  <button
                    key={preset.flags}
                    type="button"
                    onClick={() => {
                      setNmapFlags(preset.flags)
                      setCustomCmd(`nmap ${preset.flags} ${activeTarget.ip}`)
                    }}
                    style={{
                      background: nmapFlags === preset.flags ? 'rgba(184, 242, 126, 0.15)' : '#070d14',
                      color: nmapFlags === preset.flags ? 'var(--mint)' : '#8b9cb0',
                      border: nmapFlags === preset.flags ? '1px solid rgba(184, 242, 126, 0.4)' : '1px solid #1a2736',
                      padding: '5px 10px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      cursor: 'pointer',
                      fontFamily: 'var(--mono)'
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* CLI Input Terminal Header */}
          <div style={{ background: '#070c12', border: '1px solid #182432', borderRadius: '8px', overflow: 'hidden' }}>
            <div
              style={{
                background: '#0e1722',
                padding: '8px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid #1a2736'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#7a8d9e' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                <span style={{ marginLeft: '8px', fontFamily: 'var(--mono)', fontSize: '11px', color: '#94a3b8' }}>
                  root@kali-recon:~# (Nmap CLI v7.94)
                </span>
              </div>
              <button
                type="button"
                onClick={handleRunNmapScan}
                disabled={isScanning}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'var(--mint)',
                  color: '#061016',
                  fontWeight: 600,
                  fontSize: '11px',
                  padding: '5px 12px',
                  borderRadius: '4px',
                  border: 'none',
                  cursor: isScanning ? 'not-allowed' : 'pointer'
                }}
              >
                {isScanning ? (
                  <>Scanning Target...</>
                ) : (
                  <>
                    <Play size={12} fill="#061016" /> Execute Nmap Scan
                  </>
                )}
              </button>
            </div>

            {/* Command Input Row */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleRunNmapScan()
              }}
              style={{ display: 'flex', alignItems: 'center', padding: '12px 14px', background: '#0a1017', borderBottom: '1px solid #141f2b' }}
            >
              <span style={{ color: 'var(--mint)', fontFamily: 'var(--mono)', marginRight: '8px', fontSize: '13px' }}>root@kali:~#</span>
              <input
                type="text"
                value={customCmd}
                onChange={(e) => setCustomCmd(e.target.value)}
                placeholder="nmap -sS -p- 192.168.1.100"
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  color: '#f8fafc',
                  fontFamily: 'var(--mono)',
                  fontSize: '13px',
                  outline: 'none'
                }}
              />
            </form>

            {/* Output Display */}
            <div style={{ padding: '16px', minHeight: '260px', fontFamily: 'var(--mono)', fontSize: '12px', lineHeight: '1.6', color: '#cbd5e1' }}>
              {isScanning ? (
                <div style={{ color: 'var(--mint)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span>[+] Sending TCP SYN probes to {activeTarget.ip}...</span>
                  <span>[+] Analyzing TCP RST/ACK and SYN/ACK responses...</span>
                  <span>[+] Interrogating open sockets for application banner strings...</span>
                  <span style={{ opacity: 0.7 }}>... Running script engine heuristics ...</span>
                </div>
              ) : scanOutput ? (
                <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#a6b8c7' }}>{scanOutput}</pre>
              ) : (
                <div style={{ color: '#576775', textAlign: 'center', padding: '40px 0' }}>
                  Ready. Click <strong>Execute Nmap Scan</strong> or press Enter to launch the in-browser probe against <code>{activeTarget.ip}</code>.
                </div>
              )}
            </div>
          </div>

          {/* Structured Ports Breakdown Card */}
          {scanOutput && !isScanning && (
            <div style={{ background: '#0b121b', border: '1px solid #1c2b3d', borderRadius: '8px', padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ margin: 0, fontSize: '14px', color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={16} color="var(--mint)" /> Discovered Services on {activeScanTarget.name}
                </h4>
                <span style={{ fontSize: '11px', color: '#8b9cb0' }}>Role: {activeScanTarget.role}</span>
              </div>
              <div className="admin-table-wrapper" style={{ overflowX: 'auto' }}>
                <table className="admin-table" style={{ width: '100%', fontSize: '12px' }}>
                  <thead>
                    <tr>
                      <th>Port / Proto</th>
                      <th>State</th>
                      <th>Service Name</th>
                      <th>Version Banner</th>
                      <th>Security Risk Analysis</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeScanTarget.ports.map((p) => (
                      <tr key={`${p.port}-${p.proto}`}>
                        <td style={{ fontFamily: 'var(--mono)', fontWeight: 600, color: 'var(--mint)' }}>
                          {p.port}/{p.proto}
                        </td>
                        <td>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '10px',
                              textTransform: 'uppercase',
                              fontWeight: 600,
                              background:
                                p.state === 'open'
                                  ? 'rgba(16, 185, 129, 0.15)'
                                  : p.state === 'filtered'
                                  ? 'rgba(245, 158, 11, 0.15)'
                                  : 'rgba(239, 68, 68, 0.15)',
                              color:
                                p.state === 'open'
                                  ? '#10b981'
                                  : p.state === 'filtered'
                                  ? '#f59e0b'
                                  : '#ef4444'
                            }}
                          >
                            {p.state}
                          </span>
                        </td>
                        <td style={{ fontWeight: 500 }}>{p.service}</td>
                        <td style={{ color: '#94a3b8', fontFamily: 'var(--mono)', fontSize: '11px' }}>{p.version}</td>
                        <td>
                          {p.cve ? (
                            <span style={{ color: '#f87171', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', fontWeight: 600 }}>
                              <ShieldAlert size={13} /> {p.cve}
                            </span>
                          ) : (
                            <span style={{ color: '#64748b', fontSize: '11px' }}>Standard hardened service</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. WIRESHARK PCAP INSPECTOR SUB-TAB */}
      {/* ========================================================================= */}
      {activeSubTab === 'wireshark' && (
        <div className="wireshark-workbench" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Scenario Selector & Filter Header */}
          <div
            style={{
              background: '#0d1520',
              border: '1px solid #1a2736',
              borderRadius: '8px',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#7a8e9e', textTransform: 'uppercase' }}>Sample Capture:</span>
                {PCAP_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setActiveScenarioId(sc.id)
                      setWiresharkFilter('')
                      setSelectedPacketId(sc.packets[0]?.id || 1)
                    }}
                    style={{
                      background: activeScenarioId === sc.id ? 'rgba(184, 242, 126, 0.15)' : '#070d14',
                      color: activeScenarioId === sc.id ? 'var(--mint)' : '#8b9cb0',
                      border: activeScenarioId === sc.id ? '1px solid rgba(184, 242, 126, 0.4)' : '1px solid #1a2736',
                      padding: '5px 12px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    {sc.title}
                  </button>
                ))}
              </div>

              {selectedPacket?.streamData && (
                <button
                  type="button"
                  onClick={() => setStreamModalOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#1a2736',
                    color: 'var(--mint)',
                    border: '1px solid #2d3e52',
                    padding: '5px 12px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  <FileCode size={13} /> Follow TCP Stream
                </button>
              )}
            </div>

            {/* Display Filter Syntax Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#060a0f', padding: '6px 12px', borderRadius: '6px', border: '1px solid #1e2c3c' }}>
              <Filter size={14} color="#38bdf8" />
              <input
                type="text"
                value={wiresharkFilter}
                onChange={(e) => setWiresharkFilter(e.target.value)}
                placeholder='Apply Wireshark display filter ... (e.g. "http", "dns", "tcp.port == 80", "syn")'
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  color: '#f1f5f9',
                  fontFamily: 'var(--mono)',
                  fontSize: '12px',
                  outline: 'none'
                }}
              />
              {wiresharkFilter && (
                <button
                  type="button"
                  onClick={() => setWiresharkFilter('')}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '11px', cursor: 'pointer' }}
                >
                  ✕ Clear
                </button>
              )}
            </div>

            {/* Alert banner for suspicious payload */}
            <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '6px', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#fca5a5' }}>
              <ShieldAlert size={15} color="#ef4444" />
              <span>
                <strong>SOC Analysis Finding:</strong> {currentScenario.suspiciousSummary}
              </span>
            </div>
          </div>

          {/* Wireshark 3-Pane Interface */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '14px' }}>
            {/* Top Pane: Packet List Table */}
            <div style={{ background: '#0a1017', border: '1px solid #1a2736', borderRadius: '6px', overflow: 'hidden' }}>
              <div className="admin-table-wrapper" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                <table className="admin-table" style={{ width: '100%', fontSize: '11px', fontFamily: 'var(--mono)' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>No.</th>
                      <th style={{ width: '90px' }}>Time</th>
                      <th style={{ width: '120px' }}>Source</th>
                      <th style={{ width: '120px' }}>Destination</th>
                      <th style={{ width: '70px' }}>Protocol</th>
                      <th style={{ width: '60px' }}>Length</th>
                      <th>Info</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPackets.map((pkt) => {
                      const isSelected = pkt.id === selectedPacket?.id
                      const isHttp = pkt.protocol === 'HTTP'
                      const isDns = pkt.protocol === 'DNS'
                      return (
                        <tr
                          key={pkt.id}
                          onClick={() => setSelectedPacketId(pkt.id)}
                          style={{
                            cursor: 'pointer',
                            background: isSelected
                              ? '#162b3a'
                              : isHttp
                              ? 'rgba(16, 185, 129, 0.05)'
                              : isDns
                              ? 'rgba(56, 189, 248, 0.05)'
                              : 'transparent'
                          }}
                        >
                          <td style={{ color: isSelected ? 'var(--mint)' : '#64748b' }}>{pkt.id}</td>
                          <td style={{ color: '#94a3b8' }}>{pkt.time}</td>
                          <td style={{ color: '#38bdf8' }}>{pkt.source}</td>
                          <td style={{ color: '#f59e0b' }}>{pkt.destination}</td>
                          <td>
                            <span
                              style={{
                                padding: '1px 6px',
                                borderRadius: '3px',
                                fontSize: '10px',
                                fontWeight: 700,
                                background: isHttp ? '#065f46' : isDns ? '#0369a1' : '#334155',
                                color: '#f8fafc'
                              }}
                            >
                              {pkt.protocol}
                            </span>
                          </td>
                          <td style={{ color: '#94a3b8' }}>{pkt.length}</td>
                          <td style={{ color: isSelected ? '#ffffff' : '#cbd5e1' }}>{pkt.info}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom Split: Packet Details Tree & Hex Dump */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '14px' }}>
              {/* Packet Details Tree */}
              <div style={{ background: '#0a1017', border: '1px solid #1a2736', borderRadius: '6px', padding: '14px' }}>
                <h5 style={{ margin: '0 0 10px', fontSize: '12px', textTransform: 'uppercase', color: '#7a8e9e', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Layers size={13} /> Protocol Tree Decapsulation (Packet #{selectedPacket?.id})
                </h5>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px', fontFamily: 'var(--mono)' }}>
                  {selectedPacket?.layers && (
                    <>
                      <div
                        onClick={() => setExpandedLayer(expandedLayer === 'frame' ? null : 'frame')}
                        style={{ padding: '6px 8px', background: '#0f1722', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8' }}
                      >
                        {expandedLayer === 'frame' ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        <span>{selectedPacket.layers.frame}</span>
                      </div>

                      <div
                        onClick={() => setExpandedLayer(expandedLayer === 'ethernet' ? null : 'ethernet')}
                        style={{ padding: '6px 8px', background: '#0f1722', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#94a3b8' }}
                      >
                        {expandedLayer === 'ethernet' ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        <span>{selectedPacket.layers.ethernet}</span>
                      </div>

                      <div
                        onClick={() => setExpandedLayer(expandedLayer === 'ip' ? null : 'ip')}
                        style={{ padding: '6px 8px', background: '#0f1722', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#38bdf8' }}
                      >
                        {expandedLayer === 'ip' ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        <span>{selectedPacket.layers.ip}</span>
                      </div>

                      <div
                        onClick={() => setExpandedLayer(expandedLayer === 'transport' ? null : 'transport')}
                        style={{ padding: '6px 8px', background: '#0f1722', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#f59e0b' }}
                      >
                        {expandedLayer === 'transport' ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        <span>{selectedPacket.layers.transport}</span>
                      </div>

                      {selectedPacket.layers.application && (
                        <div
                          onClick={() => setExpandedLayer(expandedLayer === 'application' ? null : 'application')}
                          style={{ padding: '6px 8px', background: 'rgba(184, 242, 126, 0.1)', border: '1px solid rgba(184, 242, 126, 0.2)', borderRadius: '4px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '4px', color: 'var(--mint)' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {expandedLayer === 'application' ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                            <strong>Application Payload ({selectedPacket.protocol})</strong>
                          </div>
                          {expandedLayer === 'application' && (
                            <pre style={{ margin: '4px 0 0', padding: '6px', background: '#05090e', borderRadius: '4px', color: '#f1f5f9', whiteSpace: 'pre-wrap', fontSize: '11px' }}>
                              {selectedPacket.layers.application}
                            </pre>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Hex Dump & Raw ASCII Pane */}
              <div style={{ background: '#0a1017', border: '1px solid #1a2736', borderRadius: '6px', padding: '14px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h5 style={{ margin: 0, fontSize: '12px', textTransform: 'uppercase', color: '#7a8e9e', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Cpu size={13} /> Hexadecimal & ASCII Payload Dump
                  </h5>
                  <button
                    type="button"
                    onClick={() => handleCopyHex(selectedPacket?.hex || '')}
                    style={{ background: 'transparent', border: 'none', color: copiedHex ? 'var(--mint)' : '#64748b', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}
                  >
                    <Copy size={12} /> {copiedHex ? 'Copied!' : 'Copy Hex'}
                  </button>
                </div>
                <div style={{ flex: 1, background: '#05090e', borderRadius: '4px', padding: '10px', overflowX: 'auto', fontFamily: 'var(--mono)', fontSize: '11px', lineHeight: '1.5', color: '#94a3b8' }}>
                  <pre style={{ margin: 0 }}>{selectedPacket?.hex}</pre>
                </div>
              </div>
            </div>
          </div>

          {/* TCP Stream Reassembly Modal */}
          {streamModalOpen && selectedPacket?.streamData && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.85)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '20px'
              }}
            >
              <div style={{ background: '#0e1724', border: '1px solid #233446', borderRadius: '10px', width: '100%', maxWidth: '720px', overflow: 'hidden' }}>
                <div style={{ padding: '14px 18px', background: '#121e2c', borderBottom: '1px solid #1c2b3d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: '14px', color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FileCode size={16} color="var(--mint)" /> Reconstructed TCP Stream #{selectedPacket.id}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setStreamModalOpen(false)}
                    style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '16px', cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>
                <div style={{ padding: '20px', maxHeight: '420px', overflowY: 'auto', fontFamily: 'var(--mono)', fontSize: '12px', lineHeight: '1.6' }}>
                  <div style={{ marginBottom: '14px' }}>
                    <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#ef4444', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      Client Request ({selectedPacket.source} → {selectedPacket.destination}):
                    </span>
                    <pre style={{ background: '#180a0a', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '10px', borderRadius: '6px', color: '#fca5a5', whiteSpace: 'pre-wrap', margin: 0 }}>
                      {selectedPacket.streamData.client}
                    </pre>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#38bdf8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                      Server Response ({selectedPacket.destination} → {selectedPacket.source}):
                    </span>
                    <pre style={{ background: '#071624', border: '1px solid rgba(56, 189, 248, 0.3)', padding: '10px', borderRadius: '6px', color: '#bae6fd', whiteSpace: 'pre-wrap', margin: 0 }}>
                      {selectedPacket.streamData.server}
                    </pre>
                  </div>
                </div>
                <div style={{ padding: '12px 18px', background: '#091018', borderTop: '1px solid #1c2b3d', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setStreamModalOpen(false)}
                    style={{ background: 'var(--mint)', color: '#061016', border: 'none', padding: '6px 16px', borderRadius: '4px', fontWeight: 600, fontSize: '12px', cursor: 'pointer' }}
                  >
                    Close Stream
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
