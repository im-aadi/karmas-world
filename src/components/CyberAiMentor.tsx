import { useState, useRef, useEffect } from 'react'
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  X,
  Send,
  Sparkles,
  RotateCcw
} from 'lucide-react'

export interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  timestamp: string
  codeSnippet?: string
  hintType?: 'concept' | 'command' | 'socratic' | 'investigation'
}

interface CyberAiMentorProps {
  currentView?: string
}

const PRESET_QUESTIONS: Array<{ label: string; query: string }> = [
  { label: '🔍 How to find SQL Injection?', query: 'How do I identify and test for SQL injection vulnerabilities?' },
  { label: '⚙️ Explain x86 Zero Flag (ZF)', query: 'How does the CPU Zero Flag work in assembly branch conditions?' },
  { label: '📡 What does Nmap -sS do?', query: 'Explain TCP SYN stealth scanning with Nmap (-sS).' },
  { label: '🛡️ SOC: Handling Brute Force', query: 'What steps should a SOC Analyst take during an active SSH brute-force attack?' },
  { label: '💼 Tips for Entry-Level Sec Jobs', query: 'What are the most important skills to land a junior SOC or pentester job?' }
]

function generateAiResponse(query: string, currentView: string): { text: string; codeSnippet?: string; hintType: 'concept' | 'command' | 'socratic' | 'investigation' } {
  const q = query.toLowerCase()

  if (q.includes('sql') || q.includes('sqli')) {
    return {
      hintType: 'socratic',
      text: `Great question on SQL Injection (SQLi)!

💡 **Socratic Clue:** Think about how the database engine separates the **query instruction** from the **data value**. When applications concatenate raw user strings into SQL queries using template literals, the attacker's quotes break out of the string boundary.

**Key Questions to Ask Yourself:**
1. Where does user input enter the query?
2. Does injecting a single quote (\`'\`) trigger a database syntax error or unexpected behavior?
3. How can boolean logic (\`OR 1=1\`) force the query condition to evaluate to true for all rows?`,
      codeSnippet: `// ❌ Vulnerable (String concatenation):
const sql = "SELECT * FROM users WHERE user = '" + input + "' AND pass = '" + pass + "'";

// ✅ Secure (Parameterized Prepared Statement):
const sql = "SELECT * FROM users WHERE user = ? AND pass = ?";
db.execute(sql, [input, pass]);`
    }
  }

  if (q.includes('zero flag') || q.includes('zf') || q.includes('assembly') || q.includes('reverse') || q.includes('x86')) {
    return {
      hintType: 'concept',
      text: `In x86/x64 assembly, the **Zero Flag (ZF)** is a single-bit status indicator inside the \`EFLAGS\` / \`RFLAGS\` register.

⚙️ **How it operates:**
- When an arithmetic or comparison instruction (such as \`cmp rax, rbx\` or \`sub eax, edx\`) yields an exact arithmetic result of **zero**, the CPU sets **\`ZF = 1\`**.
- If the result is **non-zero**, the CPU sets **\`ZF = 0\`**.

🎯 **In Binary Cracking & CrackMes:**
A conditional jump instruction like \`jne\` (Jump if Not Equal) evaluates the state of \`ZF\`:
- If \`ZF == 0\` (strings or keys were NOT equal), the jump is **taken** (often jumping to "Access Denied").
- If \`ZF == 1\` (strings or keys were EQUAL), execution falls through to the authorized code path!`,
      codeSnippet: `cmp dword ptr [rbp-4], 0x1337   ; Compares user input with key (4919)
jne 0x0040113c                 ; If ZF == 0 (keys don't match), jump to Denied!
; To bypass validation without the key, reverse engineers patch 'jne' into 'nop; nop' (0x90 0x90)`
    }
  }

  if (q.includes('nmap') || q.includes('-ss') || q.includes('port scan')) {
    return {
      hintType: 'command',
      text: `**Nmap \`-sS\` (SYN Stealth Scan)** is the default and most popular port scanner technique for privileged users.

📡 **The TCP 3-Way Handshake Breakdown:**
1. **Scanner sends:** \`TCP SYN\` packet to the target port.
2. **If Port is OPEN:** Target replies with \`TCP SYN/ACK\`. The scanner immediately transmits a \`TCP RST\` (Reset) to tear down the connection before the 3-way handshake fully completes. Because an established connection is never finalized, legacy applications rarely log the connection.
3. **If Port is CLOSED:** Target replies with \`TCP RST/ACK\`.
4. **If Port is FILTERED:** A firewall silently drops the packet or replies with an ICMP unreachable error.`,
      codeSnippet: `# Common Professional Nmap Invocations:
sudo nmap -sS -sV -T4 -p 1-1000 192.168.1.100    # Fast SYN scan + Service Version
sudo nmap -sS --script=vuln target.corp          # Check ports for known CVE exploits`
    }
  }

  if (q.includes('soc') || q.includes('brute') || q.includes('incident') || q.includes('splunk')) {
    return {
      hintType: 'investigation',
      text: `🛡️ **SOC Analyst Tier-1 Triage Workflow (SSH/RDP Brute-Force Alert):**

1. **Verify Alert Authenticity:**
   - Query SIEM/syslog for high-frequency authentication failures (e.g., Windows Event ID **4625** or Linux \`sshd: Failed password\`).
   - Check if multiple usernames were attempted from a single foreign IP (password spraying or dictionary attack).

2. **Assess Blast Radius & Impact:**
   - Did any subsequent connection from that IP succeed (Event ID **4624**)? If a successful login occurred immediately after 1,000 failures, treat it as a **Confirmed Credential Compromise (P1 Incident)**.

3. **Immediate Containment:**
   - Block the attacking source IP at the edge firewall or WAF.
   - If the account was compromised, immediately revoke active session tokens, disable the user account in Active Directory / Okta, and isolate the endpoint via EDR.`,
      codeSnippet: `# Linux Terminal: Inspect top failed IP attackers:
grep "Failed password" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr | head -10`
    }
  }

  if (q.includes('job') || q.includes('career') || q.includes('interview') || q.includes('resume') || q.includes('cert')) {
    return {
      hintType: 'concept',
      text: `💼 **Winning Strategy to Land an Entry-Level Cybersecurity Role in 2026:**

1. **The Core Certifications to Target First:**
   - **CompTIA Security+ (SY0-701):** The gold baseline required by DoD 8570 and enterprise HR filters.
   - **BTL1 (Blue Team Level 1)** for defense/SOC analysts OR **eJPT (Junior Penetration Tester)** for offensive hacking.

2. **Build a Public Proof-of-Skill Portfolio:**
   - Document your home lab in a GitHub repository: e.g. setting up a Proxmox virtual lab, configuring a Wazuh / Splunk SIEM, and analyzing PCAP captures.
   - Share writeups of your CTF challenges and exercises on LinkedIn or Substack.

3. **Master the Technical Fundamentals:**
   - Networking (TCP/IP handshake, DNS, subnetting, Wireshark packet reading).
   - Linux CLI fluency (navigation, permissions, grep, process inspection).`,
      codeSnippet: `Tip: Check out Karma's World dedicated "#career" tab for 30+ technical interview scenario questions and model answers!`
    }
  }

  if (q.includes('xss') || q.includes('cross-site')) {
    return {
      hintType: 'socratic',
      text: `Cross-Site Scripting (XSS) occurs when malicious code is injected into otherwise benign and trusted websites.

🔍 **The 3 Major Flavors of XSS:**
1. **Reflected XSS:** The malicious payload is delivered in an HTTP request URL parameter and immediately reflected in the server response.
2. **Stored (Persistent) XSS:** The payload is saved in the database (e.g. comment field, forum post) and executes every time ANY user views that page.
3. **DOM-based XSS:** The vulnerability exists entirely in client-side JavaScript that writes untrusted input into execution sinks like \`document.write()\` or \`innerHTML\`.

**Remediation:** Always apply context-aware HTML entity encoding or pass user content through a trusted sanitizer like DOMPurify!`,
      codeSnippet: `// Vulnerable:
element.innerHTML = userInput;

// Secure:
element.textContent = userInput; // Browser treats as pure literal text`
    }
  }

  // Fallback intelligent response based on current view
  return {
    hintType: 'concept',
    text: `I'm analyzing your request regarding "${query}".

Currently you are exploring the **${currentView.toUpperCase()}** module of Karma's World. 

💡 **Key Takeaways & Best Practices:**
- In cybersecurity, security is never about a single firewall; it is about **Defense in Depth** (defense at network, host, application, and data layers).
- When investigating any vulnerability or system behavior, identify:
  1. What is the trust boundary?
  2. What validation or authorization occurs before the instruction executes?
  3. What telemetry logs were emitted?

Feel free to ask about specific commands (Nmap, Wireshark, GDB, Linux bash), specific vulnerabilities (SQLi, XSS, Buffer Overflows), or interview scenarios!`,
    codeSnippet: `# Quick Security Command Helper:
nmap -sV -sC [target]        # Comprehensive service reconnaissance
wireshark -r capture.pcap   # Inspect network protocol frame stream`
  }
}

export function CyberAiMentor({ currentView = 'home' }: CyberAiMentorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-init',
      sender: 'assistant',
      text: `Greetings! I am **Karma AI Mentor**, your interactive cybersecurity tutor. 

I'm here to help you break down complex network packets, reverse engineering puzzles, OWASP web vulnerabilities, and career interview prep. What would you like to explore?`,
      timestamp: 'Just now',
      hintType: 'socratic'
    }
  ])

  const chatEndRef = useRef<HTMLDivElement>(null)
  const chipsRef = useRef<HTMLDivElement>(null)

  const handleScrollChips = (direction: 'left' | 'right') => {
    if (chipsRef.current) {
      const amount = direction === 'left' ? -150 : 150
      chipsRef.current.scrollBy?.({ left: amount, behavior: 'smooth' })
    }
  }

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView?.({ behavior: 'smooth' })
    }
  }, [messages, isOpen, isTyping])

  const handleSendMessage = (textToSend?: string) => {
    const raw = (textToSend ?? input).trim()
    if (!raw) return

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: raw,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    setMessages((prev) => [...prev, userMsg])
    if (!textToSend) setInput('')
    setIsTyping(true)

    setTimeout(() => {
      const responseData = generateAiResponse(raw, currentView)
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'assistant',
        text: responseData.text,
        codeSnippet: responseData.codeSnippet,
        hintType: responseData.hintType,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
      setMessages((prev) => [...prev, assistantMsg])
      setIsTyping(false)
    }, 600)
  }

  const handleResetChat = () => {
    setMessages([
      {
        id: `msg-${Date.now()}`,
        sender: 'assistant',
        text: `Chat cleared. Ready for your next cybersecurity question or lab hint!`,
        timestamp: 'Just now',
        hintType: 'socratic'
      }
    ])
  }

  return (
    <div className="cyber-ai-mentor-root" style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 999 }}>
      {/* Floating Launch Button (When closed) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'linear-gradient(135deg, #112028, #0b141f)',
            border: '1px solid var(--mint)',
            color: 'var(--mint)',
            padding: '12px 18px',
            borderRadius: '30px',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), 0 0 16px rgba(184, 242, 126, 0.25)',
            cursor: 'pointer',
            transition: 'all 0.25s ease'
          }}
          aria-label="Open AI Cybersecurity Mentor"
        >
          <div style={{ position: 'relative' }}>
            <Bot size={20} />
            <span
              style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                boxShadow: '0 0 6px #10b981'
              }}
            />
          </div>
          <span style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.02em' }}>
            AI Cyber Mentor
          </span>
          <span
            style={{
              background: 'rgba(184, 242, 126, 0.2)',
              fontSize: '10px',
              padding: '2px 6px',
              borderRadius: '10px',
              color: '#ffffff'
            }}
          >
            Live Copilot
          </span>
        </button>
      )}

      {/* Floating Chat Window (When open) */}
      {isOpen && (
        <div
          style={{
            width: '380px',
            maxWidth: 'calc(100vw - 32px)',
            height: '560px',
            maxHeight: 'calc(100vh - 80px)',
            background: '#090f17',
            border: '1px solid #1c2b3d',
            borderRadius: '12px',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6), 0 0 20px rgba(184, 242, 126, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div
            style={{
              background: '#0e1724',
              padding: '12px 16px',
              borderBottom: '1px solid #1a2736',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  background: 'rgba(184, 242, 126, 0.15)',
                  border: '1px solid rgba(184, 242, 126, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--mint)'
                }}
              >
                <Bot size={16} />
              </div>
              <div>
                <strong style={{ fontSize: '13px', color: '#f8fafc', display: 'block', lineHeight: 1.2 }}>
                  Karma AI Copilot
                </strong>
                <span style={{ fontSize: '10px', color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} /> Online & Context-Aware
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                onClick={handleResetChat}
                style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
                title="Reset conversation"
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                title="Close mentor"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Quick Preset Questions Bar with Scroll Buttons */}
          <div
            style={{
              background: '#060a0f',
              borderBottom: '1px solid #141f2b',
              display: 'flex',
              alignItems: 'center',
              position: 'relative'
            }}
          >
            <button
              type="button"
              onClick={() => handleScrollChips('left')}
              style={{
                background: 'linear-gradient(90deg, #090f17 80%, transparent)',
                border: 'none',
                color: '#8fa0b0',
                padding: '6px 8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 2,
                height: '100%'
              }}
              aria-label="Scroll presets left"
              title="Scroll left"
            >
              <ChevronLeft size={14} />
            </button>

            <div
              ref={chipsRef}
              className="ai-preset-chips"
              style={{
                flex: 1,
                padding: '8px 4px',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none'
              }}
            >
              {PRESET_QUESTIONS.map((pq) => (
                <button
                  key={pq.label}
                  type="button"
                  onClick={() => handleSendMessage(pq.query)}
                  style={{
                    background: '#0d1520',
                    border: '1px solid #1a2736',
                    color: '#94a3b8',
                    padding: '3px 8px',
                    borderRadius: '12px',
                    fontSize: '10px',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  {pq.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleScrollChips('right')}
              style={{
                background: 'linear-gradient(270deg, #090f17 80%, transparent)',
                border: 'none',
                color: '#8fa0b0',
                padding: '6px 8px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 2,
                height: '100%'
              }}
              aria-label="Scroll presets right"
              title="Scroll right"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Chat Messages List */}
          <div className="ai-messages-scroll">
            {messages.map((m) => {
              const isUser = m.sender === 'user'
              return (
                <div
                  key={m.id}
                  style={{
                    alignSelf: isUser ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}
                >
                  <div
                    style={{
                      background: isUser ? '#0369a1' : '#0d1522',
                      color: isUser ? '#f8fafc' : '#cbd5e1',
                      border: isUser ? 'none' : '1px solid #1c2b3d',
                      borderRadius: isUser ? '10px 10px 2px 10px' : '10px 10px 10px 2px',
                      padding: '10px 12px',
                      whiteSpace: 'pre-wrap'
                    }}
                  >
                    {m.text}
                    {m.codeSnippet && (
                      <pre className="ai-code-block">
                        {m.codeSnippet}
                      </pre>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: '9px',
                      color: '#55697a',
                      alignSelf: isUser ? 'flex-end' : 'flex-start',
                      padding: '0 4px'
                    }}
                  >
                    {m.timestamp}
                  </span>
                </div>
              )
            })}

            {isTyping && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  background: '#0d1522',
                  border: '1px solid #1c2b3d',
                  borderRadius: '10px 10px 10px 2px',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: 'var(--mint)',
                  fontSize: '11px'
                }}
              >
                <Sparkles size={13} />
                <span>Karma Copilot is analyzing security principles...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSendMessage()
            }}
            style={{
              padding: '10px 12px',
              background: '#0b121b',
              borderTop: '1px solid #1a2736',
              display: 'flex',
              gap: '8px',
              alignItems: 'center'
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about security, labs, or tools..."
              style={{
                flex: 1,
                background: '#060a0f',
                border: '1px solid #233446',
                color: '#f8fafc',
                fontSize: '12px',
                padding: '8px 12px',
                borderRadius: '6px',
                outline: 'none'
              }}
            />
            <button
              type="submit"
              disabled={!input.trim()}
              style={{
                background: input.trim() ? 'var(--mint)' : '#1a2736',
                color: input.trim() ? '#061016' : '#64748b',
                border: 'none',
                width: '34px',
                height: '34px',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: input.trim() ? 'pointer' : 'default',
                transition: 'all 0.2s'
              }}
              title="Send question"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
