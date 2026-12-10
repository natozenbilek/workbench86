; PA26: IRQ2 counter
; Installs the INT 22H vector for IR2 (pointing at 0080:0800) and shows a
; count on the Port 1 lines for ever with interrupts enabled. No IR2
; handler is part of this program, so the count stays at 00H.
        ORG     0700H
        INCLUDE PATCALLS.INC

        CLI                                 ; off while the vector is written
        MOV     AX,0000H
        MOV     ES,AX                       ; ES = segment of the vector table
        MOV     WORD PTR ES:[0088H],0800H   ; INT 22H offset (22H x 4 = 0088H)
        MOV     WORD PTR ES:[008AH],0080H   ; INT 22H segment

        MOV     AL,0FFH
        OUT     UPORT1CTL,AL                ; all Port 1 lines are outputs
        MOV     BYTE PTR [COUNT],00H        ; the count starts at 0
        STI                                 ; IR2 may be taken from now on

SHOW:   MOV     AL,[COUNT]
        OUT     UPORT1,AL
        JMP     SHOW

COUNT   DB      00H                         ; an IR2 handler would count here
