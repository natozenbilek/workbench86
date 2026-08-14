; PA20: PUSHA/POPA
; Saves the general registers (PUSHA) and the flags (PUSHF), stores
; AX + BX + CX + DX as a word at DS:1000H, then restores the flags and the
; registers (POPF, POPA) and returns to the monitor with only AH changed.
        ORG     0200H
        INCLUDE PATCALLS.INC

        PUSHA                   ; AX, CX, DX, BX, SP, BP, SI, DI
        PUSHF
        ADD     AX,BX           ; the sum is kept to 16 bits
        ADD     AX,CX
        ADD     AX,DX
        MOV     [1000H],AX
        POPF                    ; undo the ADDs' flags
        POPA                    ; every register as it was at entry
        MOV     AH,EXIT
        INT     28H
