; PA04, made wrong on purpose: the byte at 4003H is never added.
        ORG     0200H

        MOV     AL,[4000H]
        ADD     AL,[4001H]
        ADD     AL,[4002H]
        MOV     [4004H],AL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
