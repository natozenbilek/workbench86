; PA27: Display + interrupts
; Shows NO INT on the display, then enables interrupts and waits for ever.
; The text is kept far from the code, in its own ORG block at 2000H.
        INCLUDE PATCALLS.INC

        ORG     2000H
MSG     DB      'NO INT',00H    ; the text and its closing 00H

        ORG     0900H           ; execution starts here
        CLI                     ; interrupts off while writing
        MOV     AH,CLRSCR
        INT     28H
        MOV     BX,OFFSET MSG
NEXT:   MOV     AL,[BX]
        CMP     AL,00H          ; end of the text?
        JE      SHOWN
        MOV     AH,WRCHAR
        PUSH    BX              ; the monitor call may change registers
        INT     28H
        POP     BX
        INC     BX
        JMP     NEXT
SHOWN:  STI
HERE:   JMP     HERE            ; wait for ever
