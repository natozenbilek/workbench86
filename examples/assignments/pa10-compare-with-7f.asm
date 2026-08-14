; PA10: Compare with 7F
; Compares the byte at 2300H with 7FH as unsigned numbers and writes
; AAH (equal), 01H (less) or FEH (greater) to 2400H.
        ORG     0400H

        MOV     AL,[2300H]
        CMP     AL,7FH          ; flags as for AL - 7FH
        JE      EQUAL
        JB      LESS            ; JB/JA compare unsigned; JL/JG would
                                ; treat 80H..FFH as negative
        MOV     DL,0FEH         ; neither equal nor below: greater
        JMP     STORE
EQUAL:  MOV     DL,0AAH
        JMP     STORE
LESS:   MOV     DL,01H
STORE:  MOV     [2400H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
