; PA28, made wrong on purpose: before STI the program writes 20H to the
; 8259's mask register (42H), meaning to turn IR5 on; a 1 bit there masks IR5.
        INCLUDE PATCALLS.INC

        ORG     0300H
        CLI                     ; no interrupts while the vector is written
        MOV     AX,0000H
        MOV     ES,AX           ; ES: the vector table's segment
        MOV     WORD PTR ES:[0094H],0400H   ; INT 25H: offset
        MOV     WORD PTR ES:[0096H],0080H   ; and segment

        MOV     AL,02H
        OUT     UCRREG1,AL      ; timer clock
        MOV     AL,08H
        OUT     UTIMER1,AL      ; Timer 1 starts counting
        MOV     AL,01H
        OUT     UIRQEN,AL       ; Timer 1 may interrupt

        MOV     AL,20H
        OUT     UPORT1CTL,AL    ; bit 5, the piezo, is an output
        MOV     BL,00H          ; BL: the line's level, low first
        MOV     AL,BL
        OUT     UPORT1,AL
        MOV     AL,20H          ; meant to switch IR5 on
        OUT     PIC1,AL
        STI

IDLE:   HLT                     ; wait for the timer's interrupt
        XOR     BL,20H
        MOV     AL,BL
        OUT     UPORT1,AL
        JMP     IDLE

        MOV     AH,EXIT         ; not reached
        INT     28H

; Timer 1's handler (INT 25H)
        ORG     0400H
T1INT:  PUSH    AX
        IN      AL,UIRQADR      ; acknowledge the MUART
        MOV     AL,08H
        OUT     UTIMER1,AL      ; the timer runs once: load it again
        MOV     AL,01H
        OUT     UIRQEN,AL
        MOV     AL,20H          ; end of interrupt
        OUT     PIC0,AL
        POP     AX
        IRET
