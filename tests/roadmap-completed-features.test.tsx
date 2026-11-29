import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { defaultRoadmapItems } from '../src/data/feedback'
import { PcapNmapCliSandbox } from '../src/components/visualizers/PcapNmapCliSandbox'
import { AssemblyReverseEngineeringPlayground } from '../src/components/visualizers/AssemblyReverseEngineeringPlayground'
import { RedVsBlueCtfArena } from '../src/components/games/RedVsBlueCtfArena'
import { OwaspWebSecurityLab } from '../src/components/visualizers/OwaspWebSecurityLab'
import { CyberAiMentor } from '../src/components/CyberAiMentor'
import { CareerInterviewHub } from '../src/components/CareerInterviewHub'

describe('Community Roadmap Completed Features Verification', () => {
  it('all roadmap items are marked as Completed with direct links', () => {
    expect(defaultRoadmapItems.length).toBe(9)
    defaultRoadmapItems.forEach((item) => {
      expect(item.status).toBe('Completed')
      expect(item.link).toBeDefined()
      expect(item.linkText).toBeDefined()
    })
  })

  it('renders PcapNmapCliSandbox and supports switching between Nmap and Wireshark', () => {
    render(<PcapNmapCliSandbox />)
    expect(screen.getByText('Interactive Nmap & Wireshark Sandbox')).toBeDefined()
    expect(screen.getByText('Nmap Port Scanner')).toBeDefined()
    expect(screen.getByText('Wireshark PCAP Inspector')).toBeDefined()

    // Switch to Wireshark PCAP Inspector
    const wiresharkBtn = screen.getByText('Wireshark PCAP Inspector')
    fireEvent.click(wiresharkBtn)
    expect(screen.getByText(/Protocol Tree Decapsulation/i)).toBeDefined()
  })

  it('renders AssemblyReverseEngineeringPlayground and allows binary patching', () => {
    render(<AssemblyReverseEngineeringPlayground />)
    expect(screen.getByText('Assembly & x86/x64 Binary Playground')).toBeDefined()
    expect(screen.getByText(/CPU Register Bank/i)).toBeDefined()

    // Find and click the patch binary button
    const patchBtn = screen.getByText('Patch Binary (NOP Jump)')
    fireEvent.click(patchBtn)
    expect(screen.getByText('✓ Binary Patched (Bypass Active)')).toBeDefined()
  })

  it('renders RedVsBlueCtfArena and allows switching factions and executing missions', () => {
    render(<RedVsBlueCtfArena />)
    expect(screen.getByRole('heading', { level: 2, name: /Red vs Blue/i })).toBeDefined()
    expect(screen.getByText(/Match Clock/i)).toBeDefined()

    // Switch to Blue Team
    const blueTeamBtn = screen.getByText(/Blue Team \(Defense\)/i)
    fireEvent.click(blueTeamBtn)
    expect(screen.getByText(/Active Defensive Hardening Missions/i)).toBeDefined()
  })

  it('renders OwaspWebSecurityLab and executes exploits with defense toggling', () => {
    render(<OwaspWebSecurityLab />)
    expect(screen.getByText('OWASP Top 10 Live Vulnerability Sandbox')).toBeDefined()
    expect(screen.getByText(/Cross-Site Scripting/i)).toBeDefined()

    // Toggle patch defense mode
    const patchBtn = screen.getByText(/VULNERABLE CODE/i)
    fireEvent.click(patchBtn)
    expect(screen.getByText(/SECURE CODE \(Patch Active\)/i)).toBeDefined()
  })

  it('renders CyberAiMentor and handles user interactions and scroll buttons', () => {
    render(<CyberAiMentor currentView="visualizers" />)
    const openBtn = screen.getByLabelText('Open Karma AI Anima')
    fireEvent.click(openBtn)
    expect(screen.getByText('Karma AI Anima')).toBeDefined()
    expect(screen.getByPlaceholderText(/Ask anything about security/i)).toBeDefined()

    // Test scroll buttons
    const scrollRightBtn = screen.getByLabelText('Scroll presets right')
    const scrollLeftBtn = screen.getByLabelText('Scroll presets left')
    expect(scrollRightBtn).toBeDefined()
    expect(scrollLeftBtn).toBeDefined()
    fireEvent.click(scrollRightBtn)
    fireEvent.click(scrollLeftBtn)
  })

  it('renders CareerInterviewHub and navigates role roadmaps, 20 questions, and checklist', () => {
    render(<CareerInterviewHub />)
    expect(screen.getByRole('heading', { level: 2, name: /Land Your Dream Job/i })).toBeDefined()
    expect(screen.getByText(/Technical Interview Simulator \(20\)/i)).toBeDefined()
    expect(screen.getByText(/Career Role Roadmaps & Salaries/i)).toBeDefined()

    // Test Quick-Fire Question button
    const quickFireBtn = screen.getByText(/Quick-Fire Question/i)
    fireEvent.click(quickFireBtn)

    // Switch to Career Roles tab
    const rolesBtn = screen.getByText(/Career Role Roadmaps & Salaries/i)
    fireEvent.click(rolesBtn)
    expect(screen.getByText(/SOC Analyst \(Tier 1 & Tier 2\)/i)).toBeDefined()
    expect(screen.getByText(/Junior \(0 – 2 Years Experience\)/i)).toBeDefined()

    // Switch to Resume & Portfolio Checklist tab
    const checklistBtn = screen.getByText(/Resume & Portfolio Playbook/i)
    fireEvent.click(checklistBtn)
    expect(screen.getByText(/Interactive Candidate Readiness Tracker/i)).toBeDefined()
    expect(screen.getByText(/Virtual Home Lab Installed & Networked/i)).toBeDefined()

    // Toggle checklist item
    const checkItem = screen.getByText(/Virtual Home Lab Installed & Networked/i)
    fireEvent.click(checkItem)
  })
})
