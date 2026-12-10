; PA22: Display addition
; Adds the bytes at DS:2000H and DS:2100H and shows XX + YY = ZZ in hex
; (the sum kept to 8 bits), then returns to the monitor.
        ORG     0700H
        INCLUDE PATCALLS.INC

        MOV     AH,CLRSCR
        INT     28H
        MOV     AL,[2000H]      ; XX
        MOV     AH,WRBYTE
        INT     28H
        MOV     BL,'+'
        CALL    SIGN
        MOV     AL,[2100H]      ; YY
        MOV     AH,WRBYTE
        INT     28H
        MOV     BL,'='
        CALL    SIGN
        MOV     AL,[2000H]      ; ZZ = XX + YY, 8 bits
        ADD     AL,[2100H]
        MOV     AH,WRBYTE
        INT     28H
        MOV     AH,EXIT
        INT     28H

; SIGN: shows a space, the character in BL, and another space.
; On the board INT 28H may change registers, so BL is kept on the
; stack during the first call. Changes AX and BX.
SIGN:   PUSH    BX
        MOV     AL,' '
        MOV     AH,WRCHAR
        INT     28H
        POP     BX              ; the character back
        MOV     AL,BL
        MOV     AH,WRCHAR
        INT     28H
        MOV     AL,' '
        MOV     AH,WRCHAR
        INT     28H
        RET
