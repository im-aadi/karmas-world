import { useState } from 'react'
import {
  Globe,
  ShieldAlert,
  ShieldCheck,
  Code2,
  Play,
  RotateCcw,
  Copy,
  Bug
} from 'lucide-react'

export type OwaspCategory = 'XSS' | 'COMMAND_INJECTION' | 'PATH_TRAVERSAL' | 'SQLI' | 'IDOR'

interface VulnerabilityScenario {
  id: OwaspCategory
  name: string
  cwe: string
  owaspRank: string
  title: string
  description: string
  defaultInput: string
  payloadPresets: Array<{ label: string; payload: string }>
  vulnerableCode: string
  secureCode: string
  explanation: string
}

const SCENARIOS: Record<OwaspCategory, VulnerabilityScenario> = {
  XSS: {
    id: 'XSS',
    name: 'Cross-Site Scripting (XSS)',
    cwe: 'CWE-79',
    owaspRank: 'A03:2021 - Injection',
    title: 'Reflected & DOM-Based XSS in Search Query',
    description: 'When user input is reflected back into the browser DOM without proper context-aware HTML entity encoding or sanitization, an attacker can execute arbitrary JavaScript in the victim’s session.',
    defaultInput: "<script>alert('XSS: Stolen Cookie: ' + document.cookie)</script>",
    payloadPresets: [
      { label: '<script> tag alert', payload: "<script>alert('XSS: Session Hijacked!')</script>" },
      { label: '<img onerror> event', payload: "<img src=x onerror=\"alert('XSS Triggered via Image Error')\">" },
      { label: '<svg onload> vector', payload: "<svg onload=\"alert('SVG XSS Executed')\">" },
      { label: 'Harmless query', payload: 'Cybersecurity Best Practices 2026' }
    ],
    vulnerableCode: `// ❌ VULNERABLE EXPRESS / REACT CODE
app.get('/search', (req, res) => {
    const query = req.query.q;
    // Unsanitized injection directly into raw HTML response:
    res.send(\`<h1>Results for: \${query}</h1>\`);
});`,
    secureCode: `// ✅ SECURE CODE (HTML Entity Encoding & DOMPurify)
import DOMPurify from 'dompurify';
import escapeHtml from 'escape-html';

app.get('/search', (req, res) => {
    const query = req.query.q || '';
    // Context-aware escaping converts < to &lt;, > to &gt;:
    const safeQuery = escapeHtml(DOMPurify.sanitize(query));
    res.send(\`<h1>Results for: \${safeQuery}</h1>\`);
});`,
    explanation: 'Unsanitized input allows malicious script injection. Escaping special HTML characters (&, <, >, ", \') ensures the browser interprets the input strictly as literal text data rather than executable code.'
  },
  COMMAND_INJECTION: {
    id: 'COMMAND_INJECTION',
    name: 'OS Command Injection',
    cwe: 'CWE-78',
    owaspRank: 'A03:2021 - Injection',
    title: 'Arbitrary Shell Command Execution via Network Ping',
    description: 'Occurs when an application passes unvalidated user input directly into a system shell interpreter (e.g. system(), exec(), popen()). Attackers can append command separators (; , && , |) to execute system commands.',
    defaultInput: '127.0.0.1; whoami && id',
    payloadPresets: [
      { label: '; whoami && id', payload: '127.0.0.1; whoami && id' },
      { label: '&& cat /etc/passwd', payload: '127.0.0.1 && cat /etc/passwd' },
      { label: '| uname -a', payload: '127.0.0.1 | uname -a' },
      { label: 'Normal IP Ping', payload: '8.8.8.8' }
    ],
    vulnerableCode: `// ❌ VULNERABLE NODE.JS CHILD_PROCESS
const { exec } = require('child_process');

app.post('/api/network/ping', (req, res) => {
    const ip = req.body.host;
    // User input is concatenated directly into a bash command string:
    exec(\`ping -c 2 \${ip}\`, (error, stdout) => {
        res.json({ output: stdout });
    });
});`,
    secureCode: `// ✅ SECURE CODE (execFile with Argument Array & IP Validation)
const { execFile } = require('child_process');
const net = require('net');

app.post('/api/network/ping', (req, res) => {
    const ip = req.body.host;
    // 1. Strict input validation against IPv4 / IPv6 syntax:
    if (!net.isIP(ip)) {
        return res.status(400).json({ error: 'Invalid IP address format' });
    }
    // 2. execFile avoids invoking a shell interpreter:
    execFile('ping', ['-c', '2', ip], (error, stdout) => {
        res.json({ output: stdout });
    });
});`,
    explanation: 'Using exec() invokes a full shell interpreter (/bin/sh) which parses semicolons and pipes. Using execFile() passes arguments as fixed data elements directly to the binary without shell syntax parsing.'
  },
  PATH_TRAVERSAL: {
    id: 'PATH_TRAVERSAL',
    name: 'Path Traversal / Arbitrary File Read',
    cwe: 'CWE-22',
    owaspRank: 'A01:2021 - Broken Access Control',
    title: 'Local File Inclusion (LFI) via Download Parameter',
    description: 'Attackers use dot-dot-slash (../../) sequences to escape the designated web document root and access sensitive files on the server operating system.',
    defaultInput: '../../../../etc/passwd',
    payloadPresets: [
      { label: '../../../../etc/passwd', payload: '../../../../etc/passwd' },
      { label: '../../../../etc/shadow', payload: '../../../../etc/shadow' },
      { label: '../../../../var/log/auth.log', payload: '../../../../var/log/auth.log' },
      { label: 'Valid File: report.pdf', payload: 'quarterly_report_2026.pdf' }
    ],
    vulnerableCode: `// ❌ VULNERABLE FILE DOWNLOAD ROUTE
const fs = require('fs');
const path = require('path');

app.get('/download', (req, res) => {
    const filename = req.query.file;
    // Unsanitized relative path concatenation:
    const filePath = path.join('/var/www/uploads', filename);
    fs.readFile(filePath, 'utf8', (err, data) => {
        res.send(data);
    });
});`,
    secureCode: `// ✅ SECURE CODE (Canonical Path Validation & Basename)
const path = require('path');
const UPLOADS_DIR = path.resolve('/var/www/uploads');

app.get('/download', (req, res) => {
    const rawFilename = req.query.file || '';
    // 1. Strip all directory traversal markers:
    const safeFilename = path.basename(rawFilename);
    const resolvedPath = path.resolve(UPLOADS_DIR, safeFilename);

    // 2. Ensure canonical path stays within safe base directory:
    if (!resolvedPath.startsWith(UPLOADS_DIR)) {
        return res.status(403).send('Forbidden: Path Traversal Detected');
    }
    res.sendFile(resolvedPath);
});`,
    explanation: 'path.basename() extracts strictly the file name portion, discarding all ../ or / prefixes. Validating that the resolved canonical path starts with the designated safe directory prevents directory escaping.'
  },
  SQLI: {
    id: 'SQLI',
    name: 'SQL Injection (Authentication Bypass)',
    cwe: 'CWE-89',
    owaspRank: 'A03:2021 - Injection',
    title: 'Tautology Authentication Bypass in Login Query',
    description: 'String concatenation of user parameters inside raw SQL queries allows attackers to inject SQL syntax, altering query logic to authenticate without a valid password.',
    defaultInput: "admin' OR '1'='1' --",
    payloadPresets: [
      { label: "admin' OR '1'='1' --", payload: "admin' OR '1'='1' --" },
      { label: "' OR 1=1 #", payload: "' OR 1=1 #" },
      { label: "admin' UNION SELECT 1, 'admin', 'hash' --", payload: "admin' UNION SELECT 1, 'admin', 'hash' --" },
      { label: 'Legitimate Username: john_doe', payload: 'john_doe' }
    ],
    vulnerableCode: `// ❌ VULNERABLE RAW SQL CONCATENATION
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    // Vulnerable string interpolation:
    const sql = \`SELECT * FROM users WHERE username = '\${username}' AND password = '\${password}'\`;
    const user = await db.query(sql);
    if (user.length > 0) res.json({ status: 'Logged In as Admin' });
});`,
    secureCode: `// ✅ SECURE CODE (Prepared Parameterized Queries)
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    // Parameter placeholders (?) treat input strictly as literals:
    const sql = 'SELECT id, username, password_hash FROM users WHERE username = ?';
    const [user] = await db.execute(sql, [username]);

    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (isMatch) res.json({ status: 'Logged in successfully' });
});`,
    explanation: 'Parameterized prepared statements send query structure and data values in separate protocol packets. Even if the user passes quotes or boolean operators, the database compiler never interprets them as SQL syntax.'
  },
  IDOR: {
    id: 'IDOR',
    name: 'Insecure Direct Object Reference (IDOR)',
    cwe: 'CWE-639',
    owaspRank: 'A01:2021 - Broken Access Control',
    title: 'Horizontal Privilege Escalation via Numerical ID Tampering',
    description: 'Applications that reference internal database IDs directly in URLs without verifying whether the requesting user owns or has permission to view that resource suffer from IDOR.',
    defaultInput: '1001',
    payloadPresets: [
      { label: 'Target CEO Payroll (ID: 1001)', payload: '1001' },
      { label: 'Target HR Director (ID: 1002)', payload: '1002' },
      { label: 'Target Finance Vault (ID: 1003)', payload: '1003' },
      { label: 'Own Account (ID: 1042)', payload: '1042' }
    ],
    vulnerableCode: `// ❌ VULNERABLE DIRECT ID QUERY WITHOUT AUTH CHECK
app.get('/api/users/:id/payroll', async (req, res) => {
    const targetUserId = req.params.id;
    // Directly queries object requested by user without permission check:
    const payrollRecord = await db.query('SELECT * FROM payroll WHERE user_id = ?', [targetUserId]);
    res.json(payrollRecord);
});`,
    secureCode: `// ✅ SECURE CODE (Session-Based Ownership Verification)
app.get('/api/users/:id/payroll', async (req, res) => {
    const targetUserId = req.params.id;
    const sessionUserId = req.session.userId;
    const userRole = req.session.role;

    // Strict Authorization: User can only view their own record unless HR Admin:
    if (sessionUserId !== targetUserId && userRole !== 'HR_ADMIN') {
        return res.status(403).json({ error: 'Access Denied: You do not own this resource' });
    }
    const payrollRecord = await db.query('SELECT * FROM payroll WHERE user_id = ?', [targetUserId]);
    res.json(payrollRecord);
});`,
    explanation: 'Never trust user-supplied object identifiers. Verify that the authenticated session identity possesses ownership rights or explicit role-based access control (RBAC) permissions before returning sensitive records.'
  }
}

export function OwaspWebSecurityLab() {
  const [selectedCategory, setSelectedCategory] = useState<OwaspCategory>('XSS')
  const [userInput, setUserInput] = useState<string>(SCENARIOS.XSS.defaultInput)
  const [isPatched, setIsPatched] = useState<boolean>(false)
  const [simulatedOutput, setSimulatedOutput] = useState<{
    status: 'exploited' | 'blocked' | 'normal'
    title: string
    details: string
    rawResponse: string
  } | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)

  const scenario = SCENARIOS[selectedCategory]

  const handleSelectScenario = (cat: OwaspCategory) => {
    setSelectedCategory(cat)
    setUserInput(SCENARIOS[cat].defaultInput)
    setIsPatched(false)
    setSimulatedOutput(null)
  }

  const handleRunExploit = () => {
    const input = userInput.trim()

    if (isPatched) {
      setSimulatedOutput({
        status: 'blocked',
        title: '🛡️ Attack Blocked by Secure Code Implementation',
        details: 'The secure patch properly sanitized the input, bound prepared statements, or verified session authorization. No unauthorized execution or data leakage occurred.',
        rawResponse: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "secure",\n  "sanitizedOutput": "${input.replace(/</g, '&lt;').replace(/>/g, '&gt;')}",\n  "protectionActive": true\n}`
      })
      return
    }

    // Vulnerable execution simulation
    if (selectedCategory === 'XSS') {
      const isScript = input.toLowerCase().includes('<script') || input.toLowerCase().includes('onerror') || input.toLowerCase().includes('onload')
      if (isScript) {
        setSimulatedOutput({
          status: 'exploited',
          title: '🚨 JavaScript Executed in Victim Browser (XSS Succeeded)',
          details: `The browser parsed your payload as executable DOM nodes. Stolen cookie value: "session_token=jwt_eyJhbGciOiJIUzI1NiIsIn...; admin=true".`,
          rawResponse: `<html>\n  <body>\n    <h1>Search Results for:</h1>\n    <div>${input}</div>\n    <!-- Document cookie exfiltrated to attacker server -->\n  </body>\n</html>`
        })
      } else {
        setSimulatedOutput({
          status: 'normal',
          title: 'Normal Content Rendered',
          details: 'Input contained standard text without script tags. Reflected safely as text.',
          rawResponse: `<h1>Search Results for: ${input}</h1>`
        })
      }
    } else if (selectedCategory === 'COMMAND_INJECTION') {
      const isInjection = input.includes(';') || input.includes('&&') || input.includes('|')
      if (isInjection) {
        setSimulatedOutput({
          status: 'exploited',
          title: '🚨 Remote OS Command Executed (Privilege: uid=33(www-data))',
          details: 'The shell interpreter executed your injected command chain. Sensitive system accounts revealed in stdout.',
          rawResponse: `PING 127.0.0.1 (127.0.0.1) 56(84) bytes of data.\n64 bytes from 127.0.0.1: icmp_seq=1 ttl=64 time=0.034 ms\n\n--- INJECTED COMMAND STDOUT ---\nuid=33(www-data) gid=33(www-data) groups=33(www-data)\nroot:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin`
        })
      } else {
        setSimulatedOutput({
          status: 'normal',
          title: 'Standard ICMP Echo Reply',
          details: 'Normal ping executed without appended shell operators.',
          rawResponse: `PING ${input} 56(84) bytes of data.\n64 bytes from ${input}: icmp_seq=1 ttl=118 time=14.2 ms\n64 bytes from ${input}: icmp_seq=2 ttl=118 time=13.9 ms\n2 packets transmitted, 2 received, 0% packet loss`
        })
      }
    } else if (selectedCategory === 'PATH_TRAVERSAL') {
      const isTraversal = input.includes('../') || input.includes('..\\')
      if (isTraversal) {
        setSimulatedOutput({
          status: 'exploited',
          title: '🚨 Arbitrary File Read: /etc/passwd Leaked',
          details: 'Directory traversal escaped the /uploads document root and dumped server operating system user accounts.',
          rawResponse: `HTTP/1.1 200 OK\nContent-Type: text/plain\n\nroot:x:0:0:root:/root:/bin/bash\nbin:x:1:1:bin:/bin:/sbin/nologin\nsysadmin:x:1000:1000:Aditya Kumar:/home/sysadmin:/bin/bash\npostgres:x:105:113:PostgreSQL Server:/var/lib/postgresql:/bin/bash`
        })
      } else {
        setSimulatedOutput({
          status: 'normal',
          title: 'Normal Document Download',
          details: 'File retrieved strictly from the designated /uploads directory.',
          rawResponse: `HTTP/1.1 200 OK\nContent-Type: application/pdf\nContent-Disposition: attachment; filename="${input}"\n\n[PDF Binary Stream - 245 KB]`
        })
      }
    } else if (selectedCategory === 'SQLI') {
      const isSqlInjection = input.includes("'") || input.includes('--') || input.toLowerCase().includes('or 1=1')
      if (isSqlInjection) {
        setSimulatedOutput({
          status: 'exploited',
          title: '🚨 SQL Authentication Tautology Bypass (Logged in as ADMIN)',
          details: 'The injected OR boolean forced the WHERE clause to evaluate to TRUE for every row. Server logged you in as the first record (Administrator).',
          rawResponse: `Constructed SQL Query:\nSELECT * FROM users WHERE username = '${input}' AND password = 'password'\n\nResult: 1 Row Returned -> { id: 1, username: 'admin', role: 'SUPER_ADMIN', token: 'auth_jwt_99182a' }\nStatus: 200 OK (Auth Bypass Complete)`
        })
      } else {
        setSimulatedOutput({
          status: 'normal',
          title: 'Authentication Rejected (Invalid Credentials)',
          details: 'User checked against database without matching password.',
          rawResponse: `SELECT * FROM users WHERE username = '${input}' AND password = 'password'\n\nResult: 0 Rows Returned (Invalid Credentials)`
        })
      }
    } else if (selectedCategory === 'IDOR') {
      if (input === '1001' || input === '1002' || input === '1003') {
        setSimulatedOutput({
          status: 'exploited',
          title: '🚨 Horizontal Privilege Escalation: Executive Record Leaked',
          details: `Logged-in User #1042 successfully requested and viewed private compensation data for Executive Account #${input}.`,
          rawResponse: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "employeeId": ${input},\n  "name": "Sarah Connor (Chief Information Security Officer)",\n  "annualSalary": "$285,000 USD",\n  "routingNumber": "021000021",\n  "bankAccount": "*********8419",\n  "performanceBonus": "$65,000 USD"\n}`
        })
      } else {
        setSimulatedOutput({
          status: 'normal',
          title: 'Own User Account Viewed',
          details: 'Request was for user #1042 (matching current session).',
          rawResponse: `HTTP/1.1 200 OK\n\n{\n  "employeeId": 1042,\n  "name": "Current Student Learner",\n  "role": "Security Trainee"\n}`
        })
      }
    }
  }

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  return (
    <div className="owasp-lab-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div className="sandbox-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span className="eyebrow-line" /> WEB APPLICATION SECURITY & PENETRATION TESTING
          </div>
          <h3 style={{ margin: '6px 0', fontSize: '22px', color: '#f8fafc' }}>
            OWASP Top 10 Live Vulnerability Sandbox
          </h3>
          <p style={{ color: '#8c9ba5', fontSize: '13px', margin: 0, maxWidth: '680px', lineHeight: '1.6' }}>
            Safely execute real web exploits in an isolated environment, inspect raw HTTP request/response flows, and toggle secure code patches to see how industry defenses neutralize attacks.
          </p>
        </div>

        {/* Patch Mode Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#0b131e', padding: '6px 14px', borderRadius: '8px', border: '1px solid #1c2b3d' }}>
          <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600 }}>
            Defense Mode:
          </span>
          <button
            type="button"
            onClick={() => {
              setIsPatched((p) => !p)
              setSimulatedOutput(null)
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              border: 'none',
              background: isPatched ? '#10b981' : '#ef4444',
              color: '#ffffff',
              boxShadow: isPatched ? '0 0 12px rgba(16, 185, 129, 0.4)' : '0 0 12px rgba(239, 68, 68, 0.4)',
              transition: 'all 0.2s'
            }}
          >
            {isPatched ? (
              <>
                <ShieldCheck size={14} /> SECURE CODE (Patch Active)
              </>
            ) : (
              <>
                <ShieldAlert size={14} /> VULNERABLE CODE (Exploits Live)
              </>
            )}
          </button>
        </div>
      </div>

      {/* OWASP Category Selector Pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {(['XSS', 'COMMAND_INJECTION', 'PATH_TRAVERSAL', 'SQLI', 'IDOR'] as OwaspCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleSelectScenario(cat)}
            style={{
              background: selectedCategory === cat ? 'rgba(184, 242, 126, 0.15)' : '#0a1017',
              color: selectedCategory === cat ? 'var(--mint)' : '#8fa0b0',
              border: selectedCategory === cat ? '1px solid rgba(184, 242, 126, 0.4)' : '1px solid #1a2736',
              padding: '8px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
          >
            <Bug size={13} color={selectedCategory === cat ? 'var(--mint)' : '#64748b'} />
            {SCENARIOS[cat].name}
          </button>
        ))}
      </div>

      {/* Scenario Briefing Banner */}
      <div style={{ background: '#0d1520', border: '1px solid #1a2736', borderRadius: '8px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h4 style={{ margin: 0, fontSize: '15px', color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Globe size={16} color="var(--mint)" /> {scenario.title}
          </h4>
          <div style={{ display: 'flex', gap: '6px' }}>
            <span style={{ fontSize: '10px', textTransform: 'uppercase', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
              {scenario.owaspRank}
            </span>
            <span style={{ fontSize: '10px', textTransform: 'uppercase', background: '#1c2b3d', color: '#7dd3fc', padding: '2px 8px', borderRadius: '4px', fontFamily: 'var(--mono)' }}>
              {scenario.cwe}
            </span>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: '1.6' }}>{scenario.description}</p>
      </div>

      {/* Interactive Exploit Workbench */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '18px' }}>
        {/* Left Column: Input Parameter & Presets */}
        <div style={{ background: '#0a1017', border: '1px solid #1a2736', borderRadius: '8px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600, marginBottom: '6px' }}>
              Test Payload Presets
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {scenario.payloadPresets.map((pr) => (
                <button
                  key={pr.label}
                  type="button"
                  onClick={() => setUserInput(pr.payload)}
                  style={{
                    background: userInput === pr.payload ? 'rgba(184, 242, 126, 0.12)' : '#070c14',
                    color: userInput === pr.payload ? 'var(--mint)' : '#8b9cb0',
                    border: userInput === pr.payload ? '1px solid rgba(184, 242, 126, 0.3)' : '1px solid #1a2736',
                    padding: '4px 10px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    fontFamily: 'var(--mono)'
                  }}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600, marginBottom: '6px' }}>
              HTTP Request Parameter / Target Input:
            </label>
            <textarea
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              rows={3}
              style={{
                width: '100%',
                background: '#060a0f',
                border: '1px solid #233446',
                color: '#f8fafc',
                fontFamily: 'var(--mono)',
                fontSize: '12px',
                padding: '10px',
                borderRadius: '6px',
                outline: 'none',
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handleRunExploit}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'var(--mint)',
                color: '#061016',
                fontWeight: 700,
                fontSize: '12px',
                padding: '8px 18px',
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <Play size={14} fill="#061016" /> Execute HTTP Attack Vector
            </button>
            <button
              type="button"
              onClick={() => {
                setUserInput(scenario.defaultInput)
                setSimulatedOutput(null)
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: 'transparent',
                color: '#94a3b8',
                border: 'none',
                fontSize: '11px',
                cursor: 'pointer'
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>

          {/* Simulated Execution Feedback Window */}
          {simulatedOutput && (
            <div
              style={{
                borderRadius: '8px',
                padding: '14px',
                background:
                  simulatedOutput.status === 'exploited'
                    ? 'rgba(239, 68, 68, 0.1)'
                    : simulatedOutput.status === 'blocked'
                    ? 'rgba(16, 185, 129, 0.1)'
                    : '#08101a',
                border:
                  simulatedOutput.status === 'exploited'
                    ? '1px solid rgba(239, 68, 68, 0.4)'
                    : simulatedOutput.status === 'blocked'
                    ? '1px solid rgba(16, 185, 129, 0.4)'
                    : '1px solid #1a2736',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <h5
                style={{
                  margin: 0,
                  fontSize: '13px',
                  fontWeight: 700,
                  color:
                    simulatedOutput.status === 'exploited'
                      ? '#f87171'
                      : simulatedOutput.status === 'blocked'
                      ? '#4ade80'
                      : '#cbd5e1'
                }}
              >
                {simulatedOutput.title}
              </h5>
              <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8', lineHeight: '1.5' }}>
                {simulatedOutput.details}
              </p>
              <pre
                style={{
                  margin: '4px 0 0',
                  padding: '8px',
                  background: '#04070b',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontFamily: 'var(--mono)',
                  color: '#e2e8f0',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '160px',
                  overflowY: 'auto'
                }}
              >
                {simulatedOutput.rawResponse}
              </pre>
            </div>
          )}
        </div>

        {/* Right Column: Code Comparison (Vulnerable vs Patched) */}
        <div style={{ background: '#0a1017', border: '1px solid #1a2736', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 14px', background: '#0e1722', borderBottom: '1px solid #182636', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: isPatched ? '#10b981' : '#f87171', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase' }}>
              <Code2 size={13} /> {isPatched ? 'Patched Implementation (Secure)' : 'Vulnerable Implementation (Exploitable)'}
            </span>
            <button
              type="button"
              onClick={() => handleCopyCode(isPatched ? scenario.secureCode : scenario.vulnerableCode)}
              style={{ background: 'transparent', border: 'none', color: copiedCode ? 'var(--mint)' : '#64748b', fontSize: '11px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <Copy size={12} /> {copiedCode ? 'Copied!' : 'Copy Code'}
            </button>
          </div>

          <div style={{ flex: 1, padding: '14px', background: '#05090e', overflowY: 'auto', fontFamily: 'var(--mono)', fontSize: '11px', lineHeight: '1.6', color: '#cbd5e1' }}>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {isPatched ? scenario.secureCode : scenario.vulnerableCode}
            </pre>
          </div>

          <div style={{ padding: '12px 14px', background: '#0b131e', borderTop: '1px solid #162434', fontSize: '11px', color: '#94a3b8', lineHeight: '1.5' }}>
            <strong style={{ color: 'var(--mint)' }}>Remediation Guide:</strong> {scenario.explanation}
          </div>
        </div>
      </div>
    </div>
  )
}
