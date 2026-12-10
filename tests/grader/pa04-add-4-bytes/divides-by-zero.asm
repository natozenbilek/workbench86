; PA04, made wrong on purpose: after the sum is stored, AX is divided by
; CL, which nothing sets. With CL = 0 the processor stops on a divide error.
        ORG     0200H

        MOV     AL,[4000H]
        ADD     AL,[4001H]
        ADD     AL,[4002H]
        ADD     AL,[4003H]
        MOV     [4004H],AL
        MOV     AH,00H
        DIV     CL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
