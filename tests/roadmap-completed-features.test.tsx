import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { defaultRoadmapItems } from '../src/data/feedback'
import { PcapNmapCliSandbox } from '../src/components/visualizers/PcapNmapCliSandbox'
import { AssemblyReverseEngineeringPlayground } from '../src/components/visualizers/AssemblyReverseEngineeringPlayground'
import { RedVsBlueCtfArena } from '../src/components/games/RedVsBlueCtfArena'

describe('Community Roadmap Completed Features Verification', () => {
  it('all roadmap items are marked as Completed with direct links', () => {
    expect(defaultRoadmapItems.length).toBe(6)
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
})
