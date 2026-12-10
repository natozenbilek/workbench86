; PA11, made wrong on purpose: JGE, signed, in both comparisons. Signed,
; 8000H..FFFFH are negative, so they lose to 7FFFH.
        ORG     0500H

        MOV     AX,[2500H]
        CMP     AX,[2600H]
        JGE     THIRD
        MOV     AX,[2600H]
THIRD:  CMP     AX,[2700H]
        JGE     STORE
        MOV     AX,[2700H]
STORE:  MOV     [2800H],AX

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
