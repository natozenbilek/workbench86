; PA05: MUL and DIV
; Multiplies E7H by C3H, divides the product by B9H, and stores the
; quotient as a word at 3000H and the remainder as a word at 3002H.
        ORG     0300H

        MOV     AL,0E7H
        MOV     BL,0C3H
        MUL     BL              ; byte MUL: AX = AL * BL = AFF5H

        ; A word DIV divides DX:AX, so DX must be 0 first. It leaves
        ; the quotient in AX and the remainder in DX, both as words.
        MOV     DX,0000H
        MOV     CX,00B9H
        DIV     CX              ; AX = 00F3H, DX = 005AH

        MOV     [3000H],AX      ; quotient
        MOV     [3002H],DX      ; remainder

        MOV     BX,0000H
        MOV     AH,04H          ; 04H = EXIT: the program ends and the monitor takes over
        INT     28H
