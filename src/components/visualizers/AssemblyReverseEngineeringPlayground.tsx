import { useState, useEffect } from 'react'
import {
  Cpu,
  RotateCcw,
  StepForward,
  Wrench,
  Terminal,
  Sparkles
} from 'lucide-react'

export interface AssemblyInstruction {
  address: string
  bytes: string
  mnemonic: string
  operands: string
  comment?: string
  isBranch?: boolean
  isTarget?: boolean
  patchable?: boolean
  patchedMnemonic?: string
  patchedBytes?: string
}

export interface RegisterState {
  rax: string
  rbx: string
  rcx: string
  rdx: string
  rsi: string
  rdi: string
  rsp: string
  rbp: string
  rip: string
  flags: {
    zf: number // Zero flag
    sf: number // Sign flag
    cf: number // Carry flag
    of: number // Overflow flag
  }
}

export interface ReChallenge {
  id: string
  name: string
  filename: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  description: string
  objective: string
  cSource: string
  decompiledC: string
  instructions: AssemblyInstruction[]
  initialRegisters: RegisterState
}

const RE_CHALLENGES: ReChallenge[] = [
  {
    id: 'crackme-01',
    name: 'CrackMe: Serial Verification Bypass',
    filename: 'crackme_license.bin',
    difficulty: 'Beginner',
    description: 'A commercial security utility checks whether the user input matches the hardcoded authorization serial (0x1337 / 4919). Reverse engineer the condition and patch the jump.',
    objective: 'Patch the conditional jump "jne 0x0040113c" into NOPs (0x90 0x90) or step through to observe the ZF comparison.',
    cSource: `// crackme_license.c
#include <stdio.h>

int verify_license(int user_key) {
    if (user_key == 0x1337) {
        printf("License Valid: Full Access Unlocked!\\n");
        return 1;
    }
    printf("Access Denied: Invalid Key.\\n");
    return 0;
}`,
    decompiledC: `// Ghidra Decompiler Output (x86_64)
undefined8 verify_license(int param_1) {
    undefined8 uVar1;
    if (param_1 == 0x1337) {
        puts("License Valid: Full Access Unlocked!");
        uVar1 = 1;
    } else {
        puts("Access Denied: Invalid Key.");
        uVar1 = 0;
    }
    return uVar1;
}`,
    initialRegisters: {
      rax: '0x0000000000000000',
      rbx: '0x0000000000000000',
      rcx: '0x00007fffffffe510',
      rdx: '0x0000000000000001',
      rsi: '0x00007fffffffe3f0',
      rdi: '0x0000000000000420', // Input key = 1056 (incorrect key)
      rsp: '0x00007fffffffe3e0',
      rbp: '0x00007fffffffe3e0',
      rip: '0x00401120',
      flags: { zf: 0, sf: 0, cf: 0, of: 0 }
    },
    instructions: [
      { address: '0x00401120', bytes: '55', mnemonic: 'push', operands: 'rbp', comment: 'Save caller frame pointer' },
      { address: '0x00401121', bytes: '48 89 e5', mnemonic: 'mov', operands: 'rbp, rsp', comment: 'Establish stack frame' },
      { address: '0x00401124', bytes: '89 7d fc', mnemonic: 'mov', operands: 'dword ptr [rbp-0x4], edi', comment: 'Store user key (0x420) on stack' },
      { address: '0x00401127', bytes: '81 7d fc 37 13 00 00', mnemonic: 'cmp', operands: 'dword ptr [rbp-0x4], 0x1337', comment: 'Compare key with 4919' },
      {
        address: '0x0040112e',
        bytes: '75 0c',
        mnemonic: 'jne',
        operands: '0x0040113c',
        comment: 'Branch to Denied if not equal (ZF=0)',
        isBranch: true,
        patchable: true,
        patchedMnemonic: 'nop; nop',
        patchedBytes: '90 90'
      },
      { address: '0x00401130', bytes: '48 8d 3d 12 0e 00 00', mnemonic: 'lea', operands: 'rdi, [rip+0xe12]', comment: '"License Valid: Full Access Unlocked!"' },
      { address: '0x00401137', bytes: 'b8 01 00 00 00', mnemonic: 'mov', operands: 'eax, 0x1', comment: 'Return value = 1' },
      { address: '0x0040113c', bytes: 'eb 0a', mnemonic: 'jmp', operands: '0x00401148', isBranch: true, isTarget: true, comment: 'Skip success logic' },
      { address: '0x0040113e', bytes: 'b8 00 00 00 00', mnemonic: 'mov', operands: 'eax, 0x0', isTarget: true, comment: 'Return value = 0 (Access Denied)' },
      { address: '0x00401143', bytes: '5d', mnemonic: 'pop', operands: 'rbp', isTarget: true, comment: 'Restore stack frame' },
      { address: '0x00401144', bytes: 'c3', mnemonic: 'ret', operands: '', comment: 'Return to caller' }
    ]
  },
  {
    id: 'xor-payload',
    name: 'XOR Shellcode Decryption Loop',
    filename: 'decrypt_stub.bin',
    difficulty: 'Intermediate',
    description: 'Malware analysis often encounters encrypted strings and payloads. Step through an x86 assembly loop decrypting an obfuscated C2 URL byte-by-byte using an XOR key (0x5A).',
    objective: 'Inspect the accumulator register (RAX / AL) as each byte is transformed by the XOR 0x5a instruction.',
    cSource: `// xor_payload.c
void decode_payload(char *buf, int len) {
    for (int i = 0; i < len; i++) {
        buf[i] ^= 0x5a; // XOR decrypt key
    }
}`,
    decompiledC: `// Ghidra Decompiler Output (x86_64)
void decode_payload(byte *buf, int len) {
    int i = 0;
    while (i < len) {
        buf[i] = buf[i] ^ 0x5a;
        i++;
    }
}`,
    initialRegisters: {
      rax: '0x0000000000000000',
      rbx: '0x0000000000000000',
      rcx: '0x0000000000000000', // loop index i
      rdx: '0x0000000000000004', // length = 4
      rsi: '0x0000000000000004',
      rdi: '0x00007fffffffe420', // Buffer address
      rsp: '0x00007fffffffe3e0',
      rbp: '0x00007fffffffe3e0',
      rip: '0x00401200',
      flags: { zf: 0, sf: 0, cf: 0, of: 0 }
    },
    instructions: [
      { address: '0x00401200', bytes: '55', mnemonic: 'push', operands: 'rbp', comment: 'Prologue' },
      { address: '0x00401201', bytes: '48 89 e5', mnemonic: 'mov', operands: 'rbp, rsp', comment: 'Frame setup' },
      { address: '0x00401204', bytes: '31 c9', mnemonic: 'xor', operands: 'ecx, ecx', comment: 'Initialize loop counter i = 0' },
      { address: '0x00401206', bytes: '8a 04 0f', mnemonic: 'mov', operands: 'al, byte ptr [rdi+rcx]', comment: 'Load cipher byte into AL register', isTarget: true },
      { address: '0x00401209', bytes: '34 5a', mnemonic: 'xor', operands: 'al, 0x5a', comment: 'Decrypt byte with key 0x5A' },
      { address: '0x0040120b', bytes: '88 04 0f', mnemonic: 'mov', operands: 'byte ptr [rdi+rcx], al', comment: 'Write back decrypted character' },
      { address: '0x0040120e', bytes: 'ff c1', mnemonic: 'inc', operands: 'ecx', comment: 'i++' },
      { address: '0x00401210', bytes: '39 d1', mnemonic: 'cmp', operands: 'ecx, edx', comment: 'Compare i with length (4)' },
      { address: '0x00401212', bytes: '75 f2', mnemonic: 'jne', operands: '0x00401206', isBranch: true, comment: 'Loop until all bytes decrypted' },
      { address: '0x00401214', bytes: '5d', mnemonic: 'pop', operands: 'rbp', isTarget: true, comment: 'Epilogue' },
      { address: '0x00401215', bytes: 'c3', mnemonic: 'ret', operands: '', comment: 'Return decrypted buffer' }
    ]
  }
]

export function AssemblyReverseEngineeringPlayground() {
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>('crackme-01')
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0)
  const [isPatched, setIsPatched] = useState<boolean>(false)
  const [registers, setRegisters] = useState<RegisterState>(RE_CHALLENGES[0].initialRegisters)
  const [consoleLogs, setConsoleLogs] = useState<string[]>([
    'GDB-Lite Engine v14.1 initialized.',
    'Loaded binary: crackme_license.bin (ELF 64-bit LSB executable, x86-64)',
    'Breakpoint 1 hit at main() -> verify_license(0x420) [0x00401120]'
  ])
  const [viewMode, setViewMode] = useState<'disasm' | 'decompiled' | 'cSource'>('disasm')

  const challenge = RE_CHALLENGES.find((c) => c.id === selectedChallengeId) || RE_CHALLENGES[0]

  useEffect(() => {
    resetState()
  }, [selectedChallengeId])

  const resetState = () => {
    setCurrentStepIndex(0)
    setIsPatched(false)
    setRegisters(challenge.initialRegisters)
    setConsoleLogs([
      `Loaded target: ${challenge.filename}`,
      `Execution halted at entrypoint: ${challenge.instructions[0].address}`
    ])
  }

  const handleStepForward = () => {
    if (currentStepIndex >= challenge.instructions.length - 1) return

    const currentInstr = challenge.instructions[currentStepIndex]
    const nextIndex = currentStepIndex + 1
    const nextInstr = challenge.instructions[nextIndex]

    // Clone register state
    const newRegs = { ...registers }
    const newLogs = [...consoleLogs]

    // Simulate crackme instruction logic
    if (challenge.id === 'crackme-01') {
      if (currentInstr.mnemonic === 'cmp') {
        // user input is 0x420 vs 0x1337
        newRegs.flags.zf = 0
        newRegs.flags.sf = 1
        newLogs.push(`[0x00401127] cmp [rbp-0x4] (0x420), 0x1337 -> Result != 0 (ZF=0, SF=1)`)
      } else if (currentInstr.mnemonic === 'jne') {
        if (isPatched) {
          newLogs.push(`[0x0040112e] NOP; NOP executed (Bypass Active! No jump taken)`)
          newLogs.push(`[INFO] Flow continues into authorization block!`)
        } else {
          newLogs.push(`[0x0040112e] jne 0x0040113c TAKEN (ZF is 0) -> Jumping to Access Denied`)
          // Jump ahead to target
          const targetIndex = challenge.instructions.findIndex((i) => i.address === '0x0040113c')
          if (targetIndex !== -1) {
            newRegs.rip = challenge.instructions[targetIndex].address
            setRegisters(newRegs)
            setCurrentStepIndex(targetIndex)
            newLogs.push(`Console Output: "❌ Access Denied: Invalid Key."`)
            setConsoleLogs(newLogs)
            return
          }
        }
      } else if (currentInstr.mnemonic === 'mov' && currentInstr.operands === 'eax, 0x1') {
        newRegs.rax = '0x0000000000000001'
        newLogs.push(`Console Output: "🎉 License Valid: Full Access Unlocked!"`)
      }
    } else if (challenge.id === 'xor-payload') {
      if (currentInstr.mnemonic === 'xor' && currentInstr.operands === 'al, 0x5a') {
        newRegs.rax = '0x0000000000000068' // 'h' (decrypted)
        newLogs.push(`[0x00401209] XOR AL, 0x5A -> Transformed 0x32 ^ 0x5A = 0x68 ('h')`)
      } else if (currentInstr.mnemonic === 'inc') {
        const nextCount = parseInt(newRegs.rcx, 16) + 1
        newRegs.rcx = `0x${nextCount.toString(16).padStart(16, '0')}`
      }
    }

    if (nextInstr) {
      newRegs.rip = nextInstr.address
    }

    setRegisters(newRegs)
    setCurrentStepIndex(nextIndex)
    setConsoleLogs(newLogs)
  }

  const handleTogglePatch = () => {
    setIsPatched((prev) => !prev)
    setConsoleLogs((prev) => [
      ...prev,
      !isPatched
        ? `[BINARY PATCH APPLIED] Opcode at 0x0040112e replaced: 75 0C (jne) -> 90 90 (NOP NOP)`
        : `[PATCH REVERTED] Restored original opcode 75 0C (jne 0x0040113c)`
    ])
  }

  return (
    <div className="assembly-playground-container">
      {/* Header */}
      <div className="sandbox-header" style={{ marginBottom: '20px' }}>
        <div>
          <div className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span className="eyebrow-line" /> REVERSE ENGINEERING & BINARY ANALYSIS
          </div>
          <h3 style={{ margin: '6px 0', fontSize: '22px' }}>Assembly & x86/x64 Binary Playground</h3>
          <p style={{ color: '#8c9ba5', fontSize: '13px', margin: 0 }}>
            Inspect compiled assembly, watch register states alter in real time, and patch binaries to bypass conditional access checks.
          </p>
        </div>

        {/* Challenge Selector */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {RE_CHALLENGES.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelectedChallengeId(ch.id)}
              style={{
                background: selectedChallengeId === ch.id ? 'rgba(184, 242, 126, 0.15)' : '#0b131e',
                color: selectedChallengeId === ch.id ? 'var(--mint)' : '#8fa0b0',
                border: selectedChallengeId === ch.id ? '1px solid rgba(184, 242, 126, 0.4)' : '1px solid #1c2b3d',
                padding: '7px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {ch.name}
            </button>
          ))}
        </div>
      </div>

      {/* Challenge Objective Banner */}
      <div
        style={{
          background: '#0d1622',
          border: '1px solid #1c2c3e',
          borderRadius: '8px',
          padding: '12px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '18px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Sparkles size={16} color="var(--mint)" />
          <span style={{ fontSize: '12px', color: '#cbd5e1' }}>
            <strong>Mission:</strong> {challenge.objective}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={handleStepForward}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'var(--mint)',
              color: '#061016',
              fontWeight: 600,
              padding: '6px 14px',
              borderRadius: '5px',
              border: 'none',
              fontSize: '11px',
              cursor: 'pointer'
            }}
          >
            <StepForward size={13} fill="#061016" /> Step Instruction (F7)
          </button>
          <button
            type="button"
            onClick={resetState}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#162332',
              color: '#94a3b8',
              padding: '6px 12px',
              borderRadius: '5px',
              border: '1px solid #243547',
              fontSize: '11px',
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={12} /> Reset
          </button>
          {challenge.id === 'crackme-01' && (
            <button
              type="button"
              onClick={handleTogglePatch}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: isPatched ? '#10b981' : '#b45309',
                color: '#ffffff',
                fontWeight: 600,
                padding: '6px 14px',
                borderRadius: '5px',
                border: 'none',
                fontSize: '11px',
                cursor: 'pointer'
              }}
            >
              <Wrench size={13} /> {isPatched ? '✓ Binary Patched (Bypass Active)' : 'Patch Binary (NOP Jump)'}
            </button>
          )}
        </div>
      </div>

      {/* Main 3-Column Layout: Code Views / Disassembly / Registers & Stack */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
        {/* Left Column: Disassembly & Intel Instructions */}
        <div style={{ background: '#080d14', border: '1px solid #162434', borderRadius: '8px', overflow: 'hidden' }}>
          <div style={{ padding: '8px 14px', background: '#0e1722', borderBottom: '1px solid #182636', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--mint)', fontFamily: 'var(--mono)', textTransform: 'uppercase' }}>
              Intel x86-64 Disassembly (IDA / Ghidra View)
            </span>
            <span style={{ fontSize: '10px', color: '#64748b' }}>RIP: {registers.rip}</span>
          </div>

          <div style={{ padding: '8px 0', maxHeight: '340px', overflowY: 'auto', fontFamily: 'var(--mono)', fontSize: '11px' }}>
            {challenge.instructions.map((inst, idx) => {
              const isCurrent = idx === currentStepIndex
              const isPatchedInstruction = inst.patchable && isPatched
              return (
                <div
                  key={inst.address}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '4px 12px',
                    background: isCurrent ? 'rgba(184, 242, 126, 0.15)' : 'transparent',
                    borderLeft: isCurrent ? '3px solid var(--mint)' : '3px solid transparent',
                    color: isCurrent ? '#ffffff' : '#94a3b8'
                  }}
                >
                  <span style={{ width: '90px', color: '#475569' }}>{inst.address}</span>
                  <span style={{ width: '80px', color: '#64748b', fontSize: '10px' }}>
                    {isPatchedInstruction ? inst.patchedBytes : inst.bytes}
                  </span>
                  <span style={{ width: '60px', fontWeight: 700, color: isPatchedInstruction ? '#10b981' : inst.isBranch ? '#f59e0b' : '#38bdf8' }}>
                    {isPatchedInstruction ? inst.patchedMnemonic : inst.mnemonic}
                  </span>
                  <span style={{ flex: 1, color: '#e2e8f0' }}>{inst.operands}</span>
                  {inst.comment && (
                    <span style={{ color: '#576f84', fontSize: '10px', fontStyle: 'italic', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      ; {inst.comment}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Center Column: High-Level C / Ghidra Decompilation */}
        <div style={{ background: '#080d14', border: '1px solid #162434', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '6px 12px', background: '#0e1722', borderBottom: '1px solid #182636', display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setViewMode('cSource')}
              style={{
                background: viewMode === 'cSource' ? '#1a2736' : 'transparent',
                color: viewMode === 'cSource' ? 'var(--mint)' : '#64748b',
                border: 'none',
                fontSize: '11px',
                padding: '4px 10px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              C Source Code
            </button>
            <button
              type="button"
              onClick={() => setViewMode('decompiled')}
              style={{
                background: viewMode === 'decompiled' ? '#1a2736' : 'transparent',
                color: viewMode === 'decompiled' ? 'var(--mint)' : '#64748b',
                border: 'none',
                fontSize: '11px',
                padding: '4px 10px',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Ghidra Decompiled View
            </button>
          </div>
          <div style={{ flex: 1, padding: '14px', background: '#05090e', overflowY: 'auto', fontFamily: 'var(--mono)', fontSize: '11px', lineHeight: '1.6', color: '#cbd5e1' }}>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {viewMode === 'decompiled' ? challenge.decompiledC : challenge.cSource}
            </pre>
          </div>
        </div>

        {/* Right Column: Registers & CPU Flags */}
        <div style={{ background: '#080d14', border: '1px solid #162434', borderRadius: '8px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <h5 style={{ margin: '0 0 8px', fontSize: '11px', textTransform: 'uppercase', color: 'var(--mint)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Cpu size={14} /> CPU Register Bank (x86_64)
            </h5>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px', fontFamily: 'var(--mono)', fontSize: '11px' }}>
              {[
                { reg: 'RAX', val: registers.rax },
                { reg: 'RBX', val: registers.rbx },
                { reg: 'RCX', val: registers.rcx },
                { reg: 'RDX', val: registers.rdx },
                { reg: 'RSI', val: registers.rsi },
                { reg: 'RDI', val: registers.rdi },
                { reg: 'RSP', val: registers.rsp },
                { reg: 'RBP', val: registers.rbp },
                { reg: 'RIP', val: registers.rip }
              ].map((r) => (
                <div key={r.reg} style={{ background: '#0c131c', padding: '4px 8px', borderRadius: '4px', border: '1px solid #182330' }}>
                  <span style={{ color: '#38bdf8', fontWeight: 700, marginRight: '6px' }}>{r.reg}:</span>
                  <span style={{ color: '#e2e8f0', fontSize: '10px' }}>{r.val.slice(-8)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CPU Flags */}
          <div>
            <h5 style={{ margin: '0 0 6px', fontSize: '11px', textTransform: 'uppercase', color: '#7a8e9e' }}>
              EFLAGS / Conditional Flags
            </h5>
            <div style={{ display: 'flex', gap: '8px', fontFamily: 'var(--mono)', fontSize: '11px' }}>
              <div style={{ background: registers.flags.zf ? '#065f46' : '#1e293b', padding: '3px 8px', borderRadius: '4px', color: registers.flags.zf ? '#a7f3d0' : '#64748b' }}>
                ZF: {registers.flags.zf}
              </div>
              <div style={{ background: registers.flags.sf ? '#7c2d12' : '#1e293b', padding: '3px 8px', borderRadius: '4px', color: registers.flags.sf ? '#fed7aa' : '#64748b' }}>
                SF: {registers.flags.sf}
              </div>
              <div style={{ background: registers.flags.cf ? '#1e3a8a' : '#1e293b', padding: '3px 8px', borderRadius: '4px', color: registers.flags.cf ? '#bfdbfe' : '#64748b' }}>
                CF: {registers.flags.cf}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Terminal GDB / Log Output */}
      <div style={{ marginTop: '16px', background: '#060a0f', border: '1px solid #141f2b', borderRadius: '6px', padding: '12px 16px', fontFamily: 'var(--mono)', fontSize: '11px', color: '#94a3b8', maxHeight: '140px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748b', marginBottom: '6px' }}>
          <Terminal size={12} /> Execution Debugger Stream:
        </div>
        {consoleLogs.map((log, i) => (
          <div key={i} style={{ color: log.includes('🎉') ? '#4ade80' : log.includes('❌') ? '#f87171' : log.includes('PATCH') ? 'var(--mint)' : '#94a3b8' }}>
            {log}
          </div>
        ))}
      </div>
    </div>
  )
}
