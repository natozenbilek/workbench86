; PA11, made wrong on purpose: only the first two words are compared; the
; word at 2700H is never looked at.
        ORG     0500H

        MOV     AX,[2500H]
        CMP     AX,[2600H]
        JAE     STORE
        MOV     AX,[2600H]
STORE:  MOV     [2800H],AX

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
