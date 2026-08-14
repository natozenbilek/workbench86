; PA12: Bit inspection
; Writes 77H to 1300H if bits 0-3 of the byte at 1200H are all 1,
; and F0H if any of them is 0.
        ORG     0300H

        MOV     AL,[1200H]
        AND     AL,0FH          ; clear bits 4-7, keep bits 0-3
        MOV     DL,0F0H         ; the answer if a bit is 0
        CMP     AL,0FH          ; are all four low bits 1?
        JNE     STORE
        MOV     DL,77H          ; yes
STORE:  MOV     [1300H],DL

FINISH: MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
