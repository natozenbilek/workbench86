; PA07: Fill memory
; Writes 77H into each of the 256 bytes from 1400H to 14FFH.
        ORG     0400H

        MOV     BX,1400H        ; BX points at the first byte
        MOV     CX,0100H        ; 256 bytes to write
FILL:   MOV     BYTE PTR [BX],77H ; BYTE PTR: write one byte, not a word
        INC     BX              ; on to the next address
        LOOP    FILL            ; CX = CX - 1, repeat until CX = 0

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
