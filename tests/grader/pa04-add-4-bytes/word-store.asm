; PA04, made wrong on purpose: the sum is right, in AL with AH = 0, but the
; store is of AX, so 4005H gets 00H as well.
        ORG     0200H

        MOV     AH,00H
        MOV     AL,[4000H]
        ADD     AL,[4001H]
        ADD     AL,[4002H]
        ADD     AL,[4003H]
        MOV     [4004H],AX

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
