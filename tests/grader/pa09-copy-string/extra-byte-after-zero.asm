; PA09, made wrong on purpose: each round also puts 55H in the byte after
; the one it writes. The next round writes over it, but after the 0 it stays.
        ORG     0200H

        MOV     SI,1000H
        MOV     DI,2000H
COPY:   MOV     AL,[SI]
        MOV     [DI],AL
        MOV     BYTE PTR [DI+1],55H
        INC     SI
        INC     DI
        CMP     AL,00H
        JNE     COPY

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
