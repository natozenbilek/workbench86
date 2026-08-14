; PA02: Add bytes
; Adds 4DH and 67H in AL and stores the 8-bit sum (B4H) at 1000H.
        ORG     0100H

        MOV     AL,4DH          ; first number
        ADD     AL,67H          ; AL = 4DH + 67H = B4H
        MOV     [1000H],AL      ; store one byte

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
