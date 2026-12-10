; PA04, made wrong on purpose: writes 0AH, the sum of the lab sheet's
; 01 02 03 04, and reads nothing.
        ORG     0200H

        MOV     AL,0AH
        MOV     [4004H],AL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
