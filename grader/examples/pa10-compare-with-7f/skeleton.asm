; PA10: Compare the byte at 2300H with 7FH (unsigned).
; Equal: 0AAH, less: 01H, greater: 0FEH at 2400H.
        ORG     0400H

        ; your code here

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
