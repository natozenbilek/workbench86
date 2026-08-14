; PA28: Timer piezo 1kHz
; MUART Timer 1 interrupts the processor again and again (INT 25H). The
; main program waits halted and changes the piezo line once per interrupt.
        INCLUDE PATCALLS.INC

        ORG     0300H
        CLI                                 ; no interrupt while setting up
        MOV     AX,0000H
        MOV     ES,AX                       ; ES = segment of the vector table
        MOV     WORD PTR ES:[0094H],0400H   ; INT 25H offset (25H x 4 = 0094H)
        MOV     WORD PTR ES:[0096H],0080H   ; INT 25H segment

        MOV     AL,02H
        OUT     UCRREG1,AL                  ; timer clock
        MOV     AL,08H
        OUT     UTIMER1,AL                  ; start Timer 1 counting down
        MOV     AL,01H
        OUT     UIRQEN,AL                   ; let Timer 1 interrupt

        MOV     AL,20H
        OUT     UPORT1CTL,AL                ; only the piezo line: output
        MOV     BL,00H                      ; BL = piezo level, low first
        MOV     AL,BL
        OUT     UPORT1,AL
        STI

IDLE:   HLT                                 ; sleep until an interrupt
        XOR     BL,20H                      ; then flip the piezo level
        MOV     AL,BL
        OUT     UPORT1,AL
        JMP     IDLE

        MOV     AH,EXIT                     ; never reached
        INT     28H

; ---- Timer 1 interrupt handler, INT 25H points here ----
        ORG     0400H
T1INT:  PUSH    AX
        IN      AL,UIRQADR                  ; acknowledge the MUART
        MOV     AL,08H
        OUT     UTIMER1,AL                  ; one-shot timer: load it again
        MOV     AL,01H
        OUT     UIRQEN,AL
        MOV     AL,20H
        OUT     PIC0,AL                     ; end of interrupt to the 8259
        POP     AX
        IRET
