; PA29: Motor speed display
; Each round sets the motor's speed from the pot (ADC to DAC, as in PA19),
; then starts MUART Timer 1 and counts the disc's pulses until its interrupt,
; one whole timer period. The handler shows four times the count in hex.
        INCLUDE PATCALLS.INC

        ORG     0500H
        CLI                                 ; interrupts off until counting
        MOV     AX,0000H
        MOV     ES,AX                       ; ES = segment of the vector table
        MOV     WORD PTR ES:[0094H],0600H   ; INT 25H offset (25H x 4 = 0094H)
        MOV     WORD PTR ES:[0096H],0080H   ; INT 25H segment

        ; ---- One round: pot -> motor, then count until the timer ----
        ; Read the pot (Port 1: bit 1 WR, bit 2 BSY, bit 3 RD)
ROUND:  MOV     AL,00H
        OUT     UMODEREG,AL                 ; Port 2 in: the ADC
        MOV     AL,0AH
        OUT     UPORT1CTL,AL                ; WR and RD are outputs
        MOV     AL,02H
        OUT     UPORT1,AL                   ; WR high, RD low
        MOV     AL,00H
        OUT     UPORT1,AL                   ; WR low
        MOV     AL,02H
        OUT     UPORT1,AL                   ; WR high: conversion starts
BUSY:   IN      AL,UPORT1
        TEST    AL,04H                      ; BSY = 1 when it is done
        JZ      BUSY
        IN      AL,UPORT2                   ; the pot value (RD still low)
        MOV     BL,AL
        MOV     AL,08H
        OUT     UPORT1,AL                   ; RD high, WR low

        ; Send it to the motor (Port 1 bit 0 EN)
        MOV     AL,01H
        OUT     UPORT1CTL,AL                ; only EN is an output
        MOV     AL,00H
        OUT     UPORT1,AL                   ; EN low
        MOV     AL,03H
        OUT     UMODEREG,AL                 ; Port 2 out: the DAC
        MOV     AL,BL
        OUT     UPORT2,AL                   ; motor speed = pot value

        ; Count rising edges of DSC (Port 1 bit 4) until TICK is set
        MOV     BYTE PTR [PULSES],00H
        MOV     BYTE PTR [TICK],00H
        IN      AL,UPORT1
        AND     AL,10H
        MOV     AH,AL                       ; AH = last DSC level

        ; Start Timer 1 now, so the count covers one whole timer period
        MOV     AL,03H
        OUT     UCRREG1,AL                  ; timer clock
        MOV     AL,0FAH
        OUT     UTIMER1,AL                  ; 250 steps
        MOV     AL,01H
        OUT     UIRQEN,AL                   ; let Timer 1 interrupt
        STI
COUNT:  IN      AL,UPORT1
        AND     AL,10H
        CMP     AL,AH                       ; same level as last time?
        JE      SAME
        MOV     AH,AL
        CMP     AL,00H                      ; went low: not a rising edge
        JE      SAME
        INC     BYTE PTR [PULSES]
SAME:   CMP     BYTE PTR [TICK],00H
        JE      COUNT
        CLI                                 ; tick seen: start a new round
        JMP     ROUND

PULSES  DB      00H                         ; pulses counted in this period
TICK    DB      00H                         ; set to 1 by the handler

; ---- Timer 1 interrupt handler, INT 25H points here ----
        ORG     0600H
T1INT:  PUSH    AX                          ; leave the main program's
        PUSH    BX                          ; registers as they were (the
        PUSH    CX                          ; monitor calls may change them)
        PUSH    DX
        IN      AL,UIRQADR                  ; acknowledge the MUART
        MOV     AL,0FAH
        OUT     UTIMER1,AL                  ; one-shot timer: load it again
        MOV     AL,01H
        OUT     UIRQEN,AL
        MOV     AH,CLRSCR
        INT     28H
        MOV     AL,[PULSES]
        SHL     AL,1
        SHL     AL,1                        ; count x 4 (mod 256)
        MOV     AH,WRBYTE
        INT     28H                         ; two hex digits
        MOV     BYTE PTR [TICK],01H         ; tell the main program
        MOV     AL,20H
        OUT     PIC0,AL                     ; end of interrupt to the 8259
        POP     DX
        POP     CX
        POP     BX
        POP     AX
        IRET
