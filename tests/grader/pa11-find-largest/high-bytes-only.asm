; PA11, made wrong on purpose: the words are loaded whole, but each compare
; looks only at their high bytes (AH and the byte at the address + 1). When
; the high bytes are equal AX is kept, whatever the low bytes are.
        ORG     0500H

        MOV     AX,[2500H]
        CMP     AH,[2601H]
        JAE     THIRD
        MOV     AX,[2600H]
THIRD:  CMP     AH,[2701H]
        JAE     STORE
        MOV     AX,[2700H]
STORE:  MOV     [2800H],AX

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
