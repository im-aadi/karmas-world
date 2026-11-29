import { useState } from 'react'
import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  FileText,
  Sparkles,
  HelpCircle
} from 'lucide-react'

export interface InterviewQuestion {
  id: string
  category: 'NETWORKING' | 'DEFENSE_SOC' | 'WEB_SECURITY' | 'CRYPTOGRAPHY' | 'BEHAVIORAL'
  difficulty: 'Entry Level' | 'Associate' | 'Mid Level'
  companyTag: string
  question: string
  modelAnswer: string
  keyTerms: string[]
  commonRedFlags: string
}

export interface CareerRole {
  id: string
  title: string
  salaryRange: string
  description: string
  dayInTheLife: string
  coreTools: string[]
  recommendedCerts: string[]
  prerequisites: string
}

const CAREER_ROLES: CareerRole[] = [
  {
    id: 'soc-analyst',
    title: 'SOC Analyst (Tier 1 & Tier 2)',
    salaryRange: '$75,000 – $105,000 USD / year',
    description: 'The front-line defender of enterprise infrastructure. Monitors SIEM dashboards 24/7, triages security alerts, investigates anomalous network activity, and escalates confirmed intrusions.',
    dayInTheLife: 'Start shift reviewing unresolved high-severity ticket queue, correlate Windows Security logs with firewall drops, triage phishing email submissions from staff, and block command-and-control IP ranges.',
    coreTools: ['Splunk / Elastic SIEM', 'Wireshark', 'CrowdStrike Falcon', 'VirusTotal', 'Any.Run Sandbox', 'Suricata / Snort'],
    recommendedCerts: ['CompTIA Security+ (SY0-701)', 'Blue Team Level 1 (BTL1)', 'CompTIA CySA+'],
    prerequisites: 'Foundational networking (TCP/IP, DNS, ports), Linux CLI basics, understanding common attack vectors.'
  },
  {
    id: 'pentester',
    title: 'Junior Penetration Tester / Ethical Hacker',
    salaryRange: '$85,000 – $120,000 USD / year',
    description: 'Legally attacks company perimeters, web applications, and internal networks to find security weaknesses before malicious adversaries exploit them.',
    dayInTheLife: 'Conduct reconnaissance on client domains, run automated port scans, manually test web inputs for SQLi and business logic flaws, draft professional remediation reports for developers.',
    coreTools: ['Burp Suite Professional', 'Nmap', 'Metasploit Framework', 'Hashcat', 'ffuf / Gobuster', 'Kali Linux'],
    recommendedCerts: ['eLearnSecurity Junior Penetration Tester (eJPT)', 'OffSec Certified Professional (OSCP)', 'Practical Network Penetration Tester (PNPT)'],
    prerequisites: 'Deep knowledge of OWASP Top 10, scripting in Python/Bash, network protocol mechanics, privilege escalation techniques.'
  },
  {
    id: 'cloud-sec',
    title: 'Cloud Security Associate (AWS / Azure / GCP)',
    salaryRange: '$95,000 – $135,000 USD / year',
    description: 'Secures modern cloud-native architectures, container workloads (Docker/Kubernetes), serverless endpoints, and Identity & Access Management (IAM) permissions.',
    dayInTheLife: 'Audit AWS IAM role policies for over-privileged wildcards (*), ensure S3 buckets have public access blocked, configure GuardDuty alerts, and write automated Terraform security compliance rules.',
    coreTools: ['AWS IAM & CloudTrail', 'Terraform / OpenTofu', 'Docker & Kubernetes', 'Wiz / Prisma Cloud', 'Git / GitHub Actions'],
    recommendedCerts: ['AWS Certified Security - Specialty', 'Microsoft Certified: Azure Security Engineer (AZ-500)', 'Certified Cloud Security Professional (CCSP)'],
    prerequisites: 'Linux system administration, infrastructure as code basics, cloud IAM role-assumption concepts.'
  },
  {
    id: 'dfir',
    title: 'Digital Forensics & Incident Response (DFIR)',
    salaryRange: '$90,000 – $130,000 USD / year',
    description: 'The cyber detective who steps in when a breach occurs. Analyzes disk images, extracts RAM memory dumps, reconstructs attacker timelines, and discovers root cause persistence.',
    dayInTheLife: 'Preserve chain-of-custody for an encrypted ransomware server, parse Master File Table (MFT) records with KAPE, extract volatile memory artifacts with Volatility, and identify initial access vectors.',
    coreTools: ['Autopsy', 'Volatility 3', 'FTK Imager', 'KAPE', 'Velociraptor', 'YARA'],
    recommendedCerts: ['GIAC Certified Incident Handler (GCIH)', 'GIAC Certified Forensic Analyst (GCFA)', 'Certified Computer Examiner (CCE)'],
    prerequisites: 'File system internals (NTFS, ext4), Windows Registry structure, memory analysis concepts.'
  },
  {
    id: 'grc-analyst',
    title: 'Governance, Risk & Compliance (GRC) Analyst',
    salaryRange: '$80,000 – $115,000 USD / year',
    description: 'Bridges technical cybersecurity with enterprise business law. Evaluates third-party vendor risks, prepares companies for external SOC 2 and ISO 27001 audits, and designs security policies.',
    dayInTheLife: 'Review vendor security questionnaires, audit access control reviews with IT managers, track compliance with HIPAA / GDPR regulations, and present cyber risk dashboards to executives.',
    coreTools: ['NIST Cybersecurity Framework (CSF)', 'ISO/IEC 27001', 'SOC 2 Type II', 'OneTrust', 'ServiceNow GRC'],
    recommendedCerts: ['Certified Information Systems Auditor (CISA)', 'Certified in Risk and Information Systems Control (CRISC)', 'CompTIA Security+'],
    prerequisites: 'Understanding of organizational risk, clear business writing skills, basic knowledge of security controls.'
  }
]

const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'q-01',
    category: 'NETWORKING',
    difficulty: 'Entry Level',
    companyTag: 'Google / Amazon / Cloudflare',
    question: 'Explain what happens technically from a security and networking standpoint when you type "https://example.com" into a browser and press Enter.',
    modelAnswer: `1. DNS Resolution: Browser checks local cache, then queries recursive resolver over UDP 53 to resolve "example.com" to an IPv4/IPv6 address (DNSSEC validates authenticity).
2. TCP 3-Way Handshake: Client sends TCP SYN, Server replies SYN-ACK, Client sends ACK on destination port 443.
3. TLS 1.3 Handshake: Client initiates ClientHello with supported cipher suites (e.g. TLS_AES_256_GCM_SHA384) and Diffie-Hellman key share. Server returns ServerHello, Certificate, and EncryptedExtensions. Public key cryptography establishes an ephemeral symmetric session key (Forward Secrecy).
4. HTTP Request over Encrypted Tunnel: Browser transmits encrypted HTTP GET request with security headers (HSTS, CSP).
5. Server Response & Rendering: Server processes request, returns encrypted HTTP 200 OK HTML payload, and terminates or keeps connection alive.`,
    keyTerms: ['DNSSEC', 'TCP 3-Way Handshake (SYN, SYN-ACK, ACK)', 'TLS 1.3 Handshake', 'Diffie-Hellman Ephemeral', 'Forward Secrecy', 'Symmetric Encryption'],
    commonRedFlags: 'Failing to mention the difference between asymmetric key exchange and symmetric data encryption, or forgetting DNS resolution entirely.'
  },
  {
    id: 'q-02',
    category: 'DEFENSE_SOC',
    difficulty: 'Entry Level',
    companyTag: 'CrowdStrike / Mandiant / Cisco',
    question: 'You are on shift as a Tier-1 SOC analyst at 2:00 AM. An EDR alert flags suspicious PowerShell process execution spawning from Microsoft Word, followed by outbound TCP connections to an unknown external IP on port 4444. What are your immediate actions?',
    modelAnswer: `1. Immediate Triage & Containment: Isolate the endpoint from the network via EDR software immediately to sever the command-and-control (C2) channel while preserving RAM memory state. Do NOT reboot or power off the machine (to preserve volatile memory forensics).
2. Process & Parent-Child Tree Analysis: Inspect parent process (WINWORD.EXE) spawning child process (POWERSHELL.EXE with -Enc Base64 encoded flags or -ExecutionPolicy Bypass). Decode the script.
3. Identify Indicators of Compromise (IoCs): Extract the foreign IP/domain, query internal proxy/firewall logs for any other hosts contacting that IP, and calculate SHA-256 hashes of dropped binaries.
4. User Communication & Ticket Escalation: Contact the employee to verify if they opened a macro-enabled email attachment, escalate to Tier-2 / Incident Response lead with detailed timeline, and submit malware hash to sandbox analysis.`,
    keyTerms: ['Endpoint Isolation', 'Preserve Volatile Memory (RAM)', 'Parent-Child Process Spawning', 'Living off the Land Binaries (LOLBins)', 'C2 Beaconing (Port 4444)', 'Indicators of Compromise (IoCs)'],
    commonRedFlags: 'Recommending to reboot or pull the power plug (which destroys RAM evidence), or failing to isolate the machine from lateral network movement.'
  },
  {
    id: 'q-03',
    category: 'WEB_SECURITY',
    difficulty: 'Associate',
    companyTag: 'Meta / Microsoft / Palantir',
    question: 'What is the fundamental difference between Cross-Site Scripting (XSS) and Cross-Site Request Forgery (CSRF), and how do you remediate both?',
    modelAnswer: `• Fundamental Difference:
  - XSS exploits the user's trust in a vulnerable application by executing malicious JavaScript in their browser context (stealing cookies, tokens, or modifying DOM).
  - CSRF exploits the server's trust in the victim's authenticated browser by tricking them into submitting unauthorized state-changing requests (transferring money, changing passwords) while their valid session cookies are automatically attached.

• Remediation Strategies:
  - For XSS: Apply context-aware HTML entity encoding on all reflected output, sanitize rich inputs with libraries like DOMPurify, and deploy a strict Content-Security-Policy (CSP) with script nonces.
  - For CSRF: Implement unique anti-CSRF challenge tokens (Synchronizer Token Pattern), configure cookies with "SameSite=Strict" or "SameSite=Lax", and require re-authentication for critical transactions.`,
    keyTerms: ['Context-Aware Encoding', 'DOMPurify', 'Content-Security-Policy (CSP)', 'SameSite Cookie Attribute', 'Anti-CSRF Tokens', 'State-Changing Requests'],
    commonRedFlags: 'Confusing XSS and CSRF, or claiming HTTPS alone protects against CSRF or XSS (it does not).'
  },
  {
    id: 'q-04',
    category: 'CRYPTOGRAPHY',
    difficulty: 'Entry Level',
    companyTag: 'Apple / IBM Security / DoD',
    question: 'Why should passwords never be stored using fast cryptographic hash functions like MD5 or SHA-256? What should you use instead, and why?',
    modelAnswer: `MD5, SHA-1, and standard SHA-256 are designed for speed in integrity verification (checksumming gigabytes of data in seconds). Because modern consumer GPUs can compute billions of SHA-256 hashes per second, offline brute-force and rainbow table attacks can crack unsalted or salted passwords in minutes.

Instead, passwords must be stored using dedicated password-hashing functions with:
1. Work Factor / Cost Parameter: Intentionally slow down computation (e.g., bcrypt, Argon2id, PBKDF2, scrypt).
2. Unique Cryptographic Salt: Prevents rainbow tables and ensures two identical passwords produce completely different hash outputs.
3. Memory Hardness: Algorithms like Argon2id require substantial RAM memory, severely crippling GPU and ASIC parallel hardware cracking farms.`,
    keyTerms: ['Work Factor / Adaptive Cost', 'Argon2id', 'bcrypt', 'Cryptographic Salt', 'Rainbow Tables', 'GPU / ASIC Resistance'],
    commonRedFlags: 'Recommending MD5 with a salt, or suggesting encrypting passwords with reversible AES rather than one-way hashing.'
  },
  {
    id: 'q-05',
    category: 'BEHAVIORAL',
    difficulty: 'Entry Level',
    companyTag: 'Deloitte / PwC / JPMorgan Chase',
    question: 'How would you explain the business risk of a critical zero-day vulnerability to a non-technical C-Suite executive who wants to delay patching because it requires 2 hours of website downtime?',
    modelAnswer: `1. Translate Technical Severity into Business Impact: Avoid overwhelming with technical jargon (CVE numbers, memory corruption). Focus on financial loss, reputational damage, and customer trust.
2. Quantify the Cost of Action vs Inaction: "While taking the system offline for 2 hours during low-traffic maintenance costs approximately $15,000 in delayed transactions, leaving this zero-day unpatched exposes the company to an estimated $3.5M average data breach fine, regulatory penalties under GDPR/CCPA, and potential days of unplanned catastrophic ransomware outage."
3. Propose a Phased Compromise: Offer proactive risk mitigations such as temporary WAF virtual patching rules, scheduling the 2-hour downtime during the lowest traffic window (e.g. 2:00 AM on Sunday), and maintaining hot backups on standby.`,
    keyTerms: ['Business Impact Analysis (BIA)', 'Risk vs Reward', 'Virtual Patching (WAF)', 'Regulatory Fines (GDPR/CCPA)', 'Off-Peak Maintenance Window'],
    commonRedFlags: 'Arguing aggressively with management, using overly dense technical jargon, or blindly accepting unacceptable security risks without documenting them.'
  }
]

export function CareerInterviewHub() {
  const [activeTab, setActiveTab] = useState<'interview' | 'roles' | 'checklist'>('interview')
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL')
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({ 'q-01': true })
  const [userNotes, setUserNotes] = useState<Record<string, string>>({})
  const [searchQuery, setSearchQuery] = useState('')

  const toggleQuestion = (id: string) => {
    setExpandedQuestions((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const filteredQuestions = INTERVIEW_QUESTIONS.filter((q) => {
    const matchesCategory = selectedCategory === 'ALL' || q.category === selectedCategory
    const matchesSearch =
      searchQuery === '' ||
      q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.modelAnswer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.companyTag.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesSearch
  })

  return (
    <section id="career" className="career-hub-section" style={{ padding: '40px 0', background: '#060a0f', color: '#e2e8f0' }}>
      <div className="wrap">
        {/* Section Heading */}
        <div style={{ marginBottom: '28px' }}>
          <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span className="eyebrow-line" /> CAREER BLUEPRINTS & INTERVIEW SIMULATOR
          </div>
          <h2 style={{ fontSize: '28px', margin: '8px 0 6px', letterSpacing: '-0.02em', color: '#f8fafc' }}>
            Land Your Dream Job in <span style={{ color: 'var(--mint)' }}>Cybersecurity</span>
          </h2>
          <p style={{ color: '#8fa0b0', fontSize: '13px', margin: 0, maxWidth: '680px', lineHeight: '1.6' }}>
            Master real technical scenario questions asked by premier security firms, explore salary roadmaps for key job roles, and build a resume that bypasses ATS filters.
          </p>
        </div>

        {/* Tab Switcher Navigation */}
        <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #1c2b3d', paddingBottom: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setActiveTab('interview')}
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
              background: activeTab === 'interview' ? 'var(--mint)' : '#0b131e',
              color: activeTab === 'interview' ? '#061016' : '#8fa0b0',
              transition: 'all 0.2s'
            }}
          >
            <HelpCircle size={14} /> Technical Interview Simulator ({INTERVIEW_QUESTIONS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('roles')}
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
              background: activeTab === 'roles' ? 'var(--mint)' : '#0b131e',
              color: activeTab === 'roles' ? '#061016' : '#8fa0b0',
              transition: 'all 0.2s'
            }}
          >
            <Briefcase size={14} /> Career Role Roadmaps & Salaries
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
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
              background: activeTab === 'checklist' ? 'var(--mint)' : '#0b131e',
              color: activeTab === 'checklist' ? '#061016' : '#8fa0b0',
              transition: 'all 0.2s'
            }}
          >
            <FileText size={14} /> Resume & Portfolio Playbook
          </button>
        </div>

        {/* ========================================================================= */}
        {/* 1. TECHNICAL INTERVIEW SIMULATOR TAB */}
        {/* ========================================================================= */}
        {activeTab === 'interview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Search & Category Filter Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', background: '#0d1520', padding: '14px', borderRadius: '8px', border: '1px solid #1a2736' }}>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {['ALL', 'NETWORKING', 'DEFENSE_SOC', 'WEB_SECURITY', 'CRYPTOGRAPHY', 'BEHAVIORAL'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      background: selectedCategory === cat ? 'rgba(184, 242, 126, 0.15)' : '#070c14',
                      color: selectedCategory === cat ? 'var(--mint)' : '#8b9cb0',
                      border: selectedCategory === cat ? '1px solid rgba(184, 242, 126, 0.4)' : '1px solid #1a2736',
                      padding: '4px 12px',
                      borderRadius: '4px',
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    {cat.replace('_', ' ')}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#070c14', padding: '6px 12px', borderRadius: '6px', border: '1px solid #1e2c3c', width: '260px' }}>
                <Search size={14} color="#64748b" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter interview questions..."
                  style={{ background: 'transparent', border: 'none', color: '#f1f5f9', fontSize: '12px', outline: 'none', width: '100%' }}
                />
              </div>
            </div>

            {/* Questions List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {filteredQuestions.map((q) => {
                const isExpanded = !!expandedQuestions[q.id]
                return (
                  <div
                    key={q.id}
                    style={{
                      background: '#0a1017',
                      border: '1px solid #1a2736',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      transition: 'border-color 0.2s'
                    }}
                  >
                    {/* Question Header Card */}
                    <div
                      onClick={() => toggleQuestion(q.id)}
                      style={{
                        padding: '16px 20px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '14px',
                        background: isExpanded ? '#0e1724' : 'transparent'
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '10px', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '4px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontWeight: 700 }}>
                            {q.category.replace('_', ' ')}
                          </span>
                          <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '4px', background: '#1c2b3d', color: '#94a3b8' }}>
                            {q.difficulty}
                          </span>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            Asked at: <strong style={{ color: '#cbd5e1' }}>{q.companyTag}</strong>
                          </span>
                        </div>
                        <h4 style={{ margin: '4px 0 0', fontSize: '15px', color: '#f8fafc', lineHeight: '1.5' }}>
                          {q.question}
                        </h4>
                      </div>
                      <div style={{ color: isExpanded ? 'var(--mint)' : '#64748b', marginTop: '4px' }}>
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                    </div>

                    {/* Expandable Model Answer & Practice Notes */}
                    {isExpanded && (
                      <div style={{ padding: '20px', borderTop: '1px solid #162434', display: 'flex', flexDirection: 'column', gap: '16px', background: '#060a0f' }}>
                        {/* Practice Notes Box */}
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 600, marginBottom: '6px' }}>
                            ✏️ Practice Your Response (Notes saved locally):
                          </label>
                          <textarea
                            value={userNotes[q.id] || ''}
                            onChange={(e) => setUserNotes((prev) => ({ ...prev, [q.id]: e.target.value }))}
                            placeholder="Draft your key talking points here before reviewing the model answer..."
                            rows={3}
                            style={{
                              width: '100%',
                              background: '#090f18',
                              border: '1px solid #1f2e40',
                              color: '#f8fafc',
                              fontSize: '12px',
                              padding: '10px',
                              borderRadius: '6px',
                              outline: 'none',
                              resize: 'vertical'
                            }}
                          />
                        </div>

                        {/* Benchmark Model Answer */}
                        <div style={{ background: '#0a121c', border: '1px solid #1a2736', borderRadius: '6px', padding: '16px' }}>
                          <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--mint)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                            <Sparkles size={13} /> Benchmark Model Answer (High Scoring)
                          </span>
                          <div style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: '1.7', whiteSpace: 'pre-wrap' }}>
                            {q.modelAnswer}
                          </div>
                        </div>

                        {/* Key Terminology & Red Flags Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                          <div style={{ background: '#0c1622', padding: '12px', borderRadius: '6px', border: '1px solid #1a293b' }}>
                            <strong style={{ fontSize: '11px', color: '#38bdf8', display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>
                              Key Industry Terminology to Mention:
                            </strong>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              {q.keyTerms.map((t) => (
                                <span key={t} style={{ background: '#060c14', color: '#7dd3fc', padding: '3px 8px', borderRadius: '4px', fontSize: '10px', fontFamily: 'var(--mono)' }}>
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div style={{ background: 'rgba(239, 68, 68, 0.08)', padding: '12px', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.25)' }}>
                            <strong style={{ fontSize: '11px', color: '#f87171', display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>
                              ⚠️ Common Candidate Red Flags to Avoid:
                            </strong>
                            <p style={{ margin: 0, fontSize: '11px', color: '#fca5a5', lineHeight: '1.5' }}>
                              {q.commonRedFlags}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 2. CAREER ROLE ROADMAPS & SALARIES TAB */}
        {/* ========================================================================= */}
        {activeTab === 'roles' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
            {CAREER_ROLES.map((role) => (
              <div
                key={role.id}
                style={{
                  background: '#0a1017',
                  border: '1px solid #1a2736',
                  borderRadius: '10px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h3 style={{ margin: 0, fontSize: '17px', color: '#f8fafc' }}>{role.title}</h3>
                    <span style={{ fontSize: '11px', color: 'var(--mint)', fontWeight: 700, fontFamily: 'var(--mono)' }}>
                      {role.salaryRange.split('/')[0]}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: '1.5' }}>{role.description}</p>
                </div>

                <div style={{ background: '#070c14', padding: '10px', borderRadius: '6px', border: '1px solid #141f2b' }}>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                    ☀️ A Typical Day on the Job:
                  </span>
                  <p style={{ margin: 0, fontSize: '11px', color: '#cbd5e1', lineHeight: '1.5' }}>{role.dayInTheLife}</p>
                </div>

                <div>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                    🛠️ Core Industry Tools:
                  </span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {role.coreTools.map((tool) => (
                      <span key={tool} style={{ background: '#101a26', color: '#7dd3fc', padding: '3px 8px', borderRadius: '4px', fontSize: '10px', fontFamily: 'var(--mono)' }}>
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '10px', textTransform: 'uppercase', color: '#7a8e9e', fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                    🏆 Recommended Certifications:
                  </span>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {role.recommendedCerts.map((cert) => (
                      <span key={cert} style={{ background: 'rgba(184, 242, 126, 0.1)', color: 'var(--mint)', border: '1px solid rgba(184, 242, 126, 0.25)', padding: '3px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: 600 }}>
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ========================================================================= */}
        {/* 3. RESUME & PORTFOLIO PLAYBOOK TAB */}
        {/* ========================================================================= */}
        {activeTab === 'checklist' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
            {/* Left Card: 7-Step Hiring Strategy */}
            <div style={{ background: '#0a1017', border: '1px solid #1a2736', borderRadius: '10px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={18} color="var(--mint)" /> The 7-Step Junior Security Hiring Playbook
              </h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: '1.6' }}>
                How candidates with zero professional experience land $80k+ cybersecurity roles by proving hands-on competence:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
                {[
                  { step: '1', title: 'Build a Virtual Home Lab', desc: 'Install VMware or VirtualBox with pfSense, Kali Linux, and Windows Server 2022. Document the network topology in GitHub.' },
                  { step: '2', title: 'Publish Walkthrough Writeups', desc: 'Complete 10 TryHackMe or Karma’s World CTF challenges and publish clear technical writeups explaining your methodology on LinkedIn or Medium.' },
                  { step: '3', title: 'Obtain CompTIA Security+ (SY0-701)', desc: 'This fulfills US DoD Directive 8570 baseline requirements and ensures your resume bypasses corporate HR filtering bots.' },
                  { step: '4', title: 'Format Your Resume for ATS (Applicant Tracking Systems)', desc: 'Include specific tool keywords: Splunk, Wireshark, Nmap, TCP/IP, Burp Suite, Linux, Active Directory, YARA.' },
                  { step: '5', title: 'Demonstrate Scripting Automation', desc: 'Add 1 or 2 small Python or Bash security scripts to your GitHub (e.g. an automated port scanner or log analyzer).' },
                  { step: '6', title: 'Leverage LinkedIn Direct Outreach', desc: 'Connect directly with SOC Managers and Senior Pentesters. Share what you learned today rather than sending generic resume blasts.' },
                  { step: '7', title: 'Master the Technical Narrative', desc: 'In interviews, structure technical answers using the STAR method (Situation, Task, Action, Result) with precise security terminology.' }
                ].map((s) => (
                  <div key={s.step} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', background: '#060a0f', padding: '10px 14px', borderRadius: '6px', border: '1px solid #162434' }}>
                    <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: 'var(--mint)', color: '#061016', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '11px', flexShrink: 0 }}>
                      {s.step}
                    </span>
                    <div>
                      <strong style={{ color: '#f8fafc', display: 'block', marginBottom: '2px' }}>{s.title}</strong>
                      <span style={{ color: '#94a3b8', lineHeight: '1.5', display: 'block' }}>{s.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Card: Sample Resume Bullet Points */}
            <div style={{ background: '#0a1017', border: '1px solid #1a2736', borderRadius: '10px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={18} color="#38bdf8" /> High-Impact Resume Action Bullets
              </h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8', lineHeight: '1.6' }}>
                Replace passive duties ("responsible for checking logs") with metric-driven, action-oriented bullet points:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
                <div style={{ background: '#060a0f', padding: '12px', borderRadius: '6px', border: '1px solid #162434' }}>
                  <span style={{ fontSize: '10px', color: 'var(--mint)', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                    ✅ For SOC Analyst Applications:
                  </span>
                  <p style={{ margin: 0, color: '#cbd5e1', lineHeight: '1.5' }}>
                    "Configured simulated Splunk enterprise instance ingesting 15+ log sources; authored custom correlation queries to detect brute-force spikes and reduced mean-time-to-triage by 35%."
                  </p>
                </div>

                <div style={{ background: '#060a0f', padding: '12px', borderRadius: '6px', border: '1px solid #162434' }}>
                  <span style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                    ✅ For Penetration Testing & AppSec:
                  </span>
                  <p style={{ margin: 0, color: '#cbd5e1', lineHeight: '1.5' }}>
                    "Audited OWASP Top 10 web vulnerabilities across full-stack REST APIs using Burp Suite; uncovered and remediated critical SQL injection and IDOR flaws prior to production deployment."
                  </p>
                </div>

                <div style={{ background: '#060a0f', padding: '12px', borderRadius: '6px', border: '1px solid #162434' }}>
                  <span style={{ fontSize: '10px', color: '#f59e0b', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                    ✅ For Active Directory & Network Hardening:
                  </span>
                  <p style={{ margin: 0, color: '#cbd5e1', lineHeight: '1.5' }}>
                    "Deployed multi-tier Windows Server 2022 Active Directory domain in virtual home lab; audited Kerberos SPN configurations to prevent Kerberoasting attacks and enforced SMBv3 packet signing."
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
