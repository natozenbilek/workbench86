; PA03: Copy registers
; Saves AX, BX, CX and DX, as they are when the program starts, into
; the four words from 3000H to 3006H.
        ORG     0100H

        ; A word is stored low byte first: 3000H gets AL, 3001H AH.
        ; Store all four before the EXIT lines change BX and AH.
        MOV     [3000H],AX
        MOV     [3002H],BX
        MOV     [3004H],CX
        MOV     [3006H],DX

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
