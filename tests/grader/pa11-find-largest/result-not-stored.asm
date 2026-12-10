; PA11, made wrong on purpose: the largest word ends up in AX, but nothing
; writes it to 2800H.
        ORG     0500H

        MOV     AX,[2500H]
        CMP     AX,[2600H]
        JAE     THIRD
        MOV     AX,[2600H]
THIRD:  CMP     AX,[2700H]
        JAE     FINISH
        MOV     AX,[2700H]

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
