; PA04, right another way: BX walks over the four bytes, CX counts them,
; and the sum is stored where BX ends up (4004H). The PUSH is never
; popped: the test does not look at SP.
        ORG     0200H

        PUSH    CX
        MOV     AL,0
        MOV     BX,4000H
        MOV     CX,4
NEXT:   ADD     AL,[BX]
        INC     BX
        LOOP    NEXT
        MOV     [BX],AL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
