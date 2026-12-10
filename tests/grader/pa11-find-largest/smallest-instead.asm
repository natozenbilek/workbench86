; PA11, made wrong on purpose: JC where JNC (JAE) belongs. AX is kept only
; when it is the smaller one, so the program finds the smallest word.
        ORG     0500H

        MOV     AX,[2500H]
        CMP     AX,[2600H]
        JC      THIRD
        MOV     AX,[2600H]
THIRD:  CMP     AX,[2700H]
        JC      STORE
        MOV     AX,[2700H]
STORE:  MOV     [2800H],AX

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
