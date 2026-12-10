; PA04, made wrong on purpose: ADC where ADD belongs, so the carry flag
; (left over from the start, or from the addition before) is added in too.
        ORG     0200H

        MOV     AL,[4000H]
        ADC     AL,[4001H]
        ADC     AL,[4002H]
        ADC     AL,[4003H]
        MOV     [4004H],AL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
