; PA04, made wrong on purpose: the sum goes to 4003H, over the last input,
; and 4004H is never written.
        ORG     0200H

        MOV     AL,[4000H]
        ADD     AL,[4001H]
        ADD     AL,[4002H]
        ADD     AL,[4003H]
        MOV     [4003H],AL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
