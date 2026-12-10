; PA11: Find largest
; Keeps the largest word seen so far in AX, comparing unsigned, and
; stores the largest of 2500H, 2600H and 2700H at 2800H.
        ORG     0500H

        MOV     AX,[2500H]      ; start with the first word
        CMP     AX,[2600H]
        JAE     THIRD           ; AX is not below the second: keep it
        MOV     AX,[2600H]      ; the second is larger
THIRD:  CMP     AX,[2700H]
        JAE     STORE           ; JAE is unsigned, so 8000H beats 7FFFH
        MOV     AX,[2700H]      ; the third is larger
STORE:  MOV     [2800H],AX

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
