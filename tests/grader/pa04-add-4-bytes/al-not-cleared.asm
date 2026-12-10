; PA04, made wrong on purpose: all four bytes are added to AL, which is
; never set first. It works only while AL happens to start at 0.
        ORG     0200H

        ADD     AL,[4000H]
        ADD     AL,[4001H]
        ADD     AL,[4002H]
        ADD     AL,[4003H]
        MOV     [4004H],AL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
